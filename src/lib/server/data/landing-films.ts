import { waitUntil } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { landingFilms } from '#db/schema/landing.ts';
import { titleBechdel, titleUm, umSource } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import type { LandingFilm, LandingList, LandingLists } from '#lib/media/types/landing.ts';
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

/** Films the page shows per list, drawn from the ones the sync stored (`LANDING_LIST_SIZE`). */
export const REEL_SIZE = 4;

const TTL_MS = 60 * 60 * 1000;
/** No films yet, or a film without its Does the Dog Die answer, is kept briefly. */
const INCOMPLETE_TTL_MS = 60 * 1000;
/** How long the page waits for Does the Dog Die before it renders without it. */
const DDD_BUDGET_MS = 1000;

/**
 * The film's Does the Dog Die answer; an error or a slow answer counts as failed. A slow lookup
 * goes on after the response, so the next reader finds its answer in the cache.
 */
async function dddLookup(imdbId: string | null): Promise<DddLookup> {
	const lookup = getTriggerTagsLive(imdbId).catch(() => failedDddLookup());
	waitUntil(lookup);
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<DddLookup>((resolve) => {
		timer = setTimeout(() => resolve(failedDddLookup()), DDD_BUDGET_MS);
	});
	try {
		return await Promise.race([lookup, timeout]);
	} finally {
		clearTimeout(timer);
	}
}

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
		: await getUnconsentingCandidates({
				title: row.title,
				imdbId: row.imdbId,
				tmdbId: String(row.tmdbId),
				releaseDate: row.releaseDate ?? ''
			});
	const entry = settledUmEntry(row.bound, candidates);
	if (entry === null && (candidates.length > 1 || row.rating === null)) return undefined;
	return entry;
}

/**
 * The verdict of the film's own page. Without an answer from Does the Dog Die, a verdict it could
 * still raise reads as not enough data, so a film never reads safer here than there.
 */
function verdict(entry: UmEntry | null, { result, failed }: DddLookup): LandingFilm['safety'] {
	const scored = scoreSafety(entry, result);
	const { tier, label } = failed && scored.tier !== 'harmful' ? scoreSafety(null, result) : scored;
	return { tier, label };
}

/** The film as the page shows it, or null when it cannot be shown. Cached per film. */
async function toLandingFilm(row: Row): Promise<LandingFilm | null> {
	const { film } = await getCached<{ film: LandingFilm | null; failed: boolean }>(
		`landing:film:v1:${row.tmdbId}`,
		({ failed }) => (failed ? INCOMPLETE_TTL_MS : TTL_MS),
		async () => {
			const entry = await settledEntry(row);
			if (entry === undefined) return { film: null, failed: false };
			const lookup = await dddLookup(row.imdbId);
			const { result: ddd, failed } = lookup;
			return {
				failed,
				film: {
					title: row.title,
					tmdbId: row.tmdbId,
					backdropPath: row.backdropPath,
					bechdelRating: row.rating,
					umConcerns: entry ? umFlagCount(entry) : null,
					dddSexualViolence: failed || ddd.itemId === null ? null : hasSexualViolenceWarning(ddd),
					safety: verdict(entry, lookup)
				}
			};
		}
	);
	return film;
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
		films.push(...(await Promise.all(drawn.map(toLandingFilm))).filter((film) => film !== null));
	}
	return films;
}

/**
 * The landing page's two lists, each a new random draw per call from the films the daily sync
 * stored. The stored films and each film's values are cached for an hour, the draw never.
 */
export async function getLandingFilms(): Promise<LandingLists> {
	const rows = await getCached(
		'landing:pool:v1',
		(pool) => (pool.length > 0 ? TTL_MS : INCOMPLETE_TTL_MS),
		readRows
	);
	const from = (list: LandingList) => draw(rows.filter((row) => row.list === list));
	const [popular, independent] = await Promise.all([from('popular'), from('independent')]);
	return { popular, independent };
}
