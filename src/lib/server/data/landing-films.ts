import { eq } from 'drizzle-orm';
import { landingFilms } from '#db/schema/landing.ts';
import { titleBechdel, titleUm, umSource } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import type { LandingFilm, LandingList, LandingLists } from '#lib/media/types/landing.ts';
import type { UmEntry } from '#lib/media/types/um.ts';
import { umFlagCount } from '#lib/media/utils/metrics.ts';
import { settledUmEntry } from '#lib/media/utils/umEntry.ts';
import { scoreSafety } from '#lib/media/utils/verdict.ts';
import { getCached } from '#lib/server/cache/index.ts';
import { db } from '#lib/server/db.ts';
import { toUmEntry } from './sources.ts';
import { getUnconsentingCandidates } from './um-candidates.ts';

/** Films the page shows per list, drawn from the ones the sync stored (`LANDING_LIST_SIZE`). */
export const REEL_SIZE = 4;

/** The stored films and their Unconsenting Media entries, so a sync shows here within the hour. */
const POOL_TTL_MS = 60 * 60 * 1000;
/** An empty pool (before the first sync) is kept briefly. */
const EMPTY_TTL_MS = 60 * 1000;

async function readRows() {
	const rows = await db
		.select({
			list: landingFilms.list,
			backdropPath: landingFilms.backdropPath,
			title: landingFilms.title,
			releaseDate: landingFilms.releaseDate,
			tmdbId: titles.tmdbId,
			imdbId: titles.imdbId,
			rating: titleBechdel.rating,
			um: umSource
		})
		.from(landingFilms)
		.innerJoin(titles, eq(titles.id, landingFilms.titleId))
		.leftJoin(titleBechdel, eq(titleBechdel.titleId, titles.id))
		.leftJoin(titleUm, eq(titleUm.titleId, titles.id))
		.leftJoin(umSource, eq(umSource.umId, titleUm.umId));
	return rows.flatMap(({ tmdbId, um, ...row }) =>
		tmdbId === null ? [] : [{ ...row, tmdbId, bound: um && toUmEntry(um) }]
	);
}

type Row = Awaited<ReturnType<typeof readRows>>[number];

/**
 * The row's Unconsenting Media entry, by the title page's rule (`settledUmEntry`). `undefined` when
 * the film cannot be shown: it has no rating, or several candidates (its title page then asks the
 * reader which one is right).
 */
async function settledEntry(row: Row): Promise<UmEntry | null | undefined> {
	const candidates = row.bound
		? []
		: await getCached(`landing:um:v1:${row.tmdbId}`, POOL_TTL_MS, () =>
				getUnconsentingCandidates({
					title: row.title,
					imdbId: row.imdbId,
					tmdbId: String(row.tmdbId),
					releaseDate: row.releaseDate ?? ''
				})
			);
	const entry = settledUmEntry(row.bound, candidates);
	if (entry === null && (candidates.length > 1 || row.rating === null)) return undefined;
	return entry;
}

/** The film as the page shows it, or null when it cannot be shown. */
async function toLandingFilm(row: Row): Promise<LandingFilm | null> {
	const entry = await settledEntry(row);
	if (entry === undefined) return null;
	const { tier, label } = scoreSafety(entry, null);
	return {
		title: row.title,
		tmdbId: row.tmdbId,
		backdropPath: row.backdropPath,
		bechdelRating: row.rating,
		umConcerns: entry ? umFlagCount(entry) : null,
		safety: { tier, label }
	};
}

/** Up to `REEL_SIZE` films at random, drawing again for each one that cannot be shown. */
async function draw(rows: Row[]): Promise<LandingFilm[]> {
	const left = [...rows];
	const films: LandingFilm[] = [];
	while (films.length < REEL_SIZE && left.length > 0) {
		const drawn = Array.from(
			{ length: Math.min(REEL_SIZE - films.length, left.length) },
			() => left.splice(Math.floor(Math.random() * left.length), 1)[0]
		);
		const shown = await Promise.all(drawn.map(toLandingFilm));
		films.push(...shown.filter((film) => film !== null));
	}
	return films;
}

/**
 * The landing page's two lists, each a new random draw per call from the films the daily sync
 * stored. The stored films and their Unconsenting Media entries are cached for an hour, the draw
 * never.
 */
export async function getLandingFilms(): Promise<LandingLists> {
	const rows = await getCached(
		'landing:pool:v1',
		(pool) => (pool.length > 0 ? POOL_TTL_MS : EMPTY_TTL_MS),
		readRows
	);
	const from = (list: LandingList) => draw(rows.filter((row) => row.list === list));
	const [popular, independent] = await Promise.all([from('popular'), from('independent')]);
	return { popular, independent };
}
