import { asc, eq } from 'drizzle-orm';
import { landingFilms } from '#db/schema/landing.ts';
import { titleBechdel, titleUm, umSource } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import type { LandingFilm, LandingLists } from '#lib/media/types/landing.ts';
import type { UmEntry } from '#lib/media/types/um.ts';
import { umFlagCount } from '#lib/media/utils/metrics.ts';
import { hasSexualViolenceWarning, scoreSafety } from '#lib/media/utils/verdict.ts';
import { getCached } from '#lib/server/cache/index.ts';
import { db } from '#lib/server/db.ts';
import { getTriggerTagsLive, type DddLookup } from '#lib/server/integrations/ddd.ts';
import { toUmEntry } from './sources.ts';
import { getUnconsentingCandidates } from './um-candidates.ts';

/** Films the page shows per list; the sync stores a few more (`LANDING_LIST_SIZE`). */
export const REEL_SIZE = 4;

const TTL_MS = 60 * 60 * 1000;
/** An empty or incomplete answer is kept briefly, so the page fills in soon after. */
const INCOMPLETE_TTL_MS = 60 * 1000;
/** How long the page waits for Does the Dog Die before it renders without it. */
const DDD_BUDGET_MS = 2500;

export interface LandingFilms {
	lists: LandingLists;
	/** Whether there are films and Does the Dog Die answered for each, so a shared cache may keep the page. */
	complete: boolean;
}

const NO_ANSWER: DddLookup = { result: { itemId: null, tags: [], isSeries: false }, failed: true };

/** The film's Does the Dog Die answer; an error or a slow answer counts as failed, as on its title page. */
async function dddLookup(imdbId: string | null): Promise<DddLookup> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<DddLookup>((resolve) => {
		timer = setTimeout(() => resolve(NO_ANSWER), DDD_BUDGET_MS);
	});
	try {
		return await Promise.race([getTriggerTagsLive(imdbId).catch(() => NO_ANSWER), timeout]);
	} finally {
		clearTimeout(timer);
	}
}

async function readRows() {
	return db
		.select({
			list: landingFilms.list,
			backdropPath: landingFilms.backdropPath,
			title: titles.title,
			year: titles.year,
			tmdbId: titles.tmdbId,
			imdbId: titles.imdbId,
			rating: titleBechdel.rating,
			um: umSource
		})
		.from(landingFilms)
		.innerJoin(titles, eq(titles.id, landingFilms.titleId))
		.leftJoin(titleBechdel, eq(titleBechdel.titleId, titles.id))
		.leftJoin(titleUm, eq(titleUm.titleId, titles.id))
		.leftJoin(umSource, eq(umSource.umId, titleUm.umId))
		.orderBy(asc(landingFilms.list), asc(landingFilms.position));
}

type Row = Awaited<ReturnType<typeof readRows>>[number];
interface RatedRow extends Row {
	tmdbId: number;
	/** The Unconsenting Media entry its title page shows without a reader's pick. */
	entry: UmEntry | null;
}

/**
 * A row with its Unconsenting Media entry, by the title page's rule (`TitleView`): the bound
 * entry, else a lone candidate. Null when the film has no page, no rating, or several candidates
 * (its title page then asks the reader which one is right).
 */
async function withEntry(row: Row): Promise<RatedRow | null> {
	const { tmdbId } = row;
	if (tmdbId === null) return null;
	const candidates = row.um
		? [toUmEntry(row.um)]
		: await getUnconsentingCandidates({
				title: row.title,
				imdbId: row.imdbId,
				tmdbId: String(tmdbId),
				releaseDate: row.year === null ? '' : String(row.year)
			});
	if (candidates.length > 1 || (candidates.length === 0 && row.rating === null)) return null;
	return { ...row, tmdbId, entry: candidates[0] ?? null };
}

/** The film as the page shows it: the entry and Does the Dog Die, scored as on its title page. */
async function toLandingFilm(row: RatedRow): Promise<{ film: LandingFilm; failed: boolean }> {
	const { result: ddd, failed } = await dddLookup(row.imdbId);
	const { tier, label } = scoreSafety(row.entry, ddd);
	return {
		failed,
		film: {
			title: row.title,
			tmdbId: row.tmdbId,
			backdropPath: row.backdropPath,
			bechdelRating: row.rating,
			umConcerns: row.entry ? umFlagCount(row.entry) : null,
			dddSexualViolence: hasSexualViolenceWarning(ddd),
			safety: { tier, label }
		}
	};
}

/**
 * The landing page's two lists, `REEL_SIZE` films each at most, from the rows the daily sync
 * stored. Cached for an hour; an empty or incomplete answer for a minute.
 */
export function getLandingFilms(): Promise<LandingFilms> {
	return getCached<LandingFilms>(
		'landing:films:v1',
		(value) => (value.complete ? TTL_MS : INCOMPLETE_TTL_MS),
		async () => {
			const rows = (await Promise.all((await readRows()).map(withEntry))).filter(
				(row) => row !== null
			);
			const read = (list: keyof LandingLists) =>
				Promise.all(
					rows
						.filter((row) => row.list === list)
						.slice(0, REEL_SIZE)
						.map(toLandingFilm)
				);
			const [popular, independent] = await Promise.all([read('popular'), read('independent')]);
			const shown = [...popular, ...independent];
			return {
				lists: {
					popular: popular.map(({ film }) => film),
					independent: independent.map(({ film }) => film)
				},
				complete: shown.length > 0 && shown.every(({ failed }) => !failed)
			};
		}
	);
}
