import { beforeEach, describe, expect, it } from 'vitest';
import { umFlagColumns } from '#db/schema/columns.ts';
import { titleBechdel, umSource } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import { clearCache } from '#lib/server/cache/index.ts';
import { getCatalogueCounts } from '#lib/server/data/catalogue.ts';
import { db } from '#lib/server/db.ts';

const FLAGS = Object.fromEntries(Object.keys(umFlagColumns()).map((k) => [k, false])) as Record<
	keyof ReturnType<typeof umFlagColumns>,
	boolean
>;

beforeEach(() => clearCache());

async function rated(n: number) {
	const [row] = await db
		.insert(titles)
		.values({ kind: 'movie', title: `F${n}`, cleanTitle: `f${n}` })
		.returning();
	await db.insert(titleBechdel).values({ titleId: row.id, bechdelId: n, rating: 3 });
}

describe('getCatalogueCounts', () => {
	it('counts Bechdel ratings and UM entries, and keeps the answer in the cache', async () => {
		await rated(1);
		await db.insert(umSource).values([
			{ umId: 1, cleanName: 'x', cleanTitleKey: 'x', ...FLAGS },
			{ umId: 2, cleanName: 'y', cleanTitleKey: 'y', ...FLAGS }
		]);
		expect(await getCatalogueCounts()).toEqual({ bechdelRatings: 1, umEntries: 2 });

		await rated(2);
		expect((await getCatalogueCounts()).bechdelRatings).toBe(1);
		await clearCache();
		expect((await getCatalogueCounts()).bechdelRatings).toBe(2);
	});
});
