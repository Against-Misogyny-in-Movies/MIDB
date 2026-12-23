import { and, desc, eq, getTableColumns, isNotNull, or } from 'drizzle-orm';
import type { Db } from '../../client.ts';
import { chunkForD1 } from '../../lib/chunkForD1.ts';
import { hasMajorStudio } from '../../lib/majorStudios.ts';
import { landingFilms, type landingList } from '../../schema/landing.ts';
import { titleBechdel, titleUm } from '../../schema/sources.ts';
import { titles } from '../../schema/titles.ts';
import { isMain } from '../../../scripts/lib/is-main.ts';
import { runSync } from './lib/run.ts';
import { readTmdbFilm, type TmdbFilm } from './lib/tmdb-film.ts';

/** Films stored per list: the pool each page load draws its few films from. */
export const LANDING_LIST_SIZE = 50;
/** How far down the popularity order the sync looks, one TMDB request per film. */
const MAX_CANDIDATES = 300;
// A row binds every column of its table.
const ROW_COLUMNS = Object.keys(getTableColumns(landingFilms)).length;
const DELAY_MS = 250; // stay under TMDB rate limit (40 req/10s)

type ListName = (typeof landingList)[number];
type ListRow = typeof landingFilms.$inferInsert;

/**
 * Picks the landing page's two lists and replaces the stored ones. Both read the films with a
 * Bechdel Test rating or an Unconsenting Media entry in order of popularity, and skip a film
 * without a TMDB backdrop:
 *
 * - `popular`: the first films in that order.
 * - `independent`: the next ones with no major studio among TMDB's production companies
 *   (`hasMajorStudio`). A film TMDB lists no company for is left out, because nothing says it is
 *   independent. A film is never in both lists.
 *
 * The write is one batch, so a reader never sees half a list. When no film qualifies, the stored
 * lists stay as they were.
 */
export async function syncLanding(
	db: Db,
	lookUp: (tmdbId: number) => Promise<TmdbFilm | null>,
	{ delayMs = DELAY_MS, log = console.log }: { delayMs?: number; log?: (line: string) => void } = {}
): Promise<Record<ListName, number>> {
	const candidates = await db
		.select({ id: titles.id, tmdbId: titles.tmdbId })
		.from(titles)
		.leftJoin(titleBechdel, eq(titleBechdel.titleId, titles.id))
		.leftJoin(titleUm, eq(titleUm.titleId, titles.id))
		.where(
			and(
				eq(titles.kind, 'movie'),
				isNotNull(titles.tmdbId),
				// The page looks up Does the Dog Die by IMDb id.
				isNotNull(titles.imdbId),
				isNotNull(titles.popularity),
				or(isNotNull(titleBechdel.titleId), isNotNull(titleUm.titleId))
			)
		)
		.orderBy(desc(titles.popularity))
		.limit(MAX_CANDIDATES);

	const rows: ListRow[] = [];
	const counts: Record<ListName, number> = { popular: 0, independent: 0 };

	for (const { id, tmdbId } of candidates) {
		if (counts.popular >= LANDING_LIST_SIZE && counts.independent >= LANDING_LIST_SIZE) break;
		const film = await lookUp(tmdbId!);
		if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
		if (!film?.backdropPath || film.adult) continue;
		const list = counts.popular < LANDING_LIST_SIZE ? 'popular' : 'independent';
		if (list === 'independent' && (film.companies.length === 0 || hasMajorStudio(film.companies)))
			continue;
		rows.push({
			list,
			position: counts[list]++,
			titleId: id,
			title: film.title,
			releaseDate: film.releaseDate,
			backdropPath: film.backdropPath
		});
	}

	if (rows.length === 0) {
		log('Landing: no rated film has a TMDB backdrop, so the lists stay as they were.');
		return counts;
	}
	await db.batch([
		db.delete(landingFilms),
		...chunkForD1(rows, ROW_COLUMNS).map((chunk) => db.insert(landingFilms).values(chunk))
	]);
	log(`Landing: ${counts.popular} popular and ${counts.independent} independent films listed.`);
	return counts;
}

if (isMain(import.meta.url)) {
	await runSync(process.argv.slice(2), async (db, _sources, { fixtures }) => {
		if (fixtures) throw new Error('The landing lists are read from TMDB; there are no fixtures.');
		const token = process.env.TMDB_API_TOKEN;
		if (!token) throw new Error('TMDB_API_TOKEN env var is required');
		await syncLanding(db, (tmdbId) => readTmdbFilm(tmdbId, token));
	});
}
