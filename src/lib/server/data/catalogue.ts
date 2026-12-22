import { count } from 'drizzle-orm';
import { db } from '#lib/server/db.ts';
import { getCached } from '#lib/server/cache/index.ts';
import { titleBechdel, umSource } from '#db/schema/sources.ts';
import type { CatalogueCounts } from '#lib/media/types/landing.ts';

/** Seeded data changes on the daily sync, so the counts are kept for an hour. */
const COUNTS_TTL_MS = 60 * 60 * 1000;

/** Row counts of `title_bechdel` and `um_source`, cached for an hour. */
export function getCatalogueCounts(): Promise<CatalogueCounts> {
	return getCached('catalogue:counts', COUNTS_TTL_MS, async () => {
		const [[bechdel], [um]] = await Promise.all([
			db.select({ n: count() }).from(titleBechdel),
			db.select({ n: count() }).from(umSource)
		]);
		return { bechdelRatings: bechdel.n, umEntries: um.n };
	});
}
