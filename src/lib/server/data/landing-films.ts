import { waitUntil } from 'cloudflare:workers';
import { asc, eq } from 'drizzle-orm';
import { landingFilms } from '#db/schema/landing.ts';
import { titleBechdel, titleUm, umSource } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import type { LandingFilm, LandingLists } from '#lib/media/types/landing.ts';
import type { UmEntry } from '#lib/media/types/um.ts';
import { umFlagCount } from '#lib/media/utils/metrics.ts';
import { settledUmEntry } from '#lib/media/utils/umEntry.ts';
import { hasSexualViolenceWarning, scoreSafety } from '#lib/media/utils/verdict.ts';
import { getCached } from '#lib/server/cache/index.ts';
import { db } from '#lib/server/db.ts';
import {
	failedDddLookup,
	getTriggerTagsLive,
	type DddLookup
} from '#lib/server/integrations/ddd.ts';
import { toUmEntry } from './sources.ts';
import { getUnconsentingCandidates } from './um-candidates.ts';

/** Films the page shows per list; the sync stores a few more (`LANDING_LIST_SIZE`). */
export const REEL_SIZE = 4;

const TTL_MS = 60 * 60 * 1000;
/** An empty or incomplete answer is kept briefly, so the page fills in soon after. */
const INCOMPLETE_TTL_MS = 60 * 1000;
/** How long the page waits for Does the Dog Die before it renders without it. */
const DDD_BUDGET_MS = 1000;

export interface LandingFilms {
	lists: LandingLists;
	/** Whether there are films and Does the Dog Die answered for each, so a shared cache may keep the page. */
	complete: boolean;
}

type AskDdd = (imdbId: string | null) => Promise<DddLookup>;

/**
 * Asks Does the Dog Die about one film at a time, in the order asked, as a visit to each title
 * page would: a burst for every film at once can be refused. An error counts as failed.
 */
function dddQueue(): AskDdd {
	let last: Promise<unknown> = Promise.resolve();
	return (imdbId) => {
		const lookup = last
			.then(() => getTriggerTagsLive(imdbId))
			.catch((err: unknown) => {
				console.error('[landing] Does the Dog Die lookup failed', err);
				return failedDddLookup();
			});
		last = lookup;
		return lookup;
	};
}

/**
 * The film's Does the Dog Die answer; one that takes too long counts as failed. Its lookup goes
 * on after the response, so the next reader finds the answer in the cache.
 */
async function dddLookup(ask: AskDdd, imdbId: string | null): Promise<DddLookup> {
	const lookup = ask(imdbId);
	waitUntil(lookup);
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<DddLookup>((resolve) => {
		timer = setTimeout(() => {
			console.warn('[landing] Does the Dog Die took longer than the page waits');
			resolve(failedDddLookup());
		}, DDD_BUDGET_MS);
	});
	try {
		return await Promise.race([lookup, timeout]);
	} finally {
		clearTimeout(timer);
	}
}

async function readRows() {
	return db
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
 * A row with its Unconsenting Media entry, by the title page's rule (`settledUmEntry`). Null when
 * the film has no page, no rating, or several candidates (its title page then asks the reader
 * which one is right).
 */
async function withEntry(row: Row): Promise<RatedRow | null> {
	const { tmdbId } = row;
	if (tmdbId === null) return null;
	const candidates = row.um
		? []
		: await getUnconsentingCandidates({
				title: row.title,
				imdbId: row.imdbId,
				tmdbId: String(tmdbId),
				releaseDate: row.releaseDate ?? ''
			});
	const entry = settledUmEntry(row.um && toUmEntry(row.um), candidates);
	if (entry === null && (candidates.length > 1 || row.rating === null)) return null;
	return { ...row, tmdbId, entry };
}

/**
 * The verdict of the film's own page. Without an answer from Does the Dog Die, a warning from
 * Unconsenting Media stands, and "Safer to watch" reads as not enough data: nothing has cleared
 * the film.
 */
function verdict(entry: UmEntry | null, { result, failed }: DddLookup): LandingFilm['safety'] {
	const scored = scoreSafety(entry, result);
	const { tier, label } = failed && scored.tier === 'safe' ? scoreSafety(null, result) : scored;
	return { tier, label };
}

/** The film as the page shows it, and whether Does the Dog Die failed to answer for it. */
async function toLandingFilm(
	row: RatedRow,
	ask: AskDdd
): Promise<{ film: LandingFilm; failed: boolean }> {
	const lookup = await dddLookup(ask, row.imdbId);
	const { result: ddd, failed } = lookup;
	return {
		failed,
		film: {
			title: row.title,
			tmdbId: row.tmdbId,
			backdropPath: row.backdropPath,
			bechdelRating: row.rating,
			umConcerns: row.entry ? umFlagCount(row.entry) : null,
			dddSexualViolence: failed || ddd.itemId === null ? null : hasSexualViolenceWarning(ddd),
			safety: verdict(row.entry, lookup)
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
			const ask = dddQueue();
			const read = (list: keyof LandingLists) =>
				Promise.all(
					rows
						.filter((row) => row.list === list)
						.slice(0, REEL_SIZE)
						.map((row) => toLandingFilm(row, ask))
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
