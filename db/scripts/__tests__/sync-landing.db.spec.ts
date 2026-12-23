import { asc, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { landingFilms } from '#db/schema/landing.ts';
import { titleBechdel } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import { LANDING_LIST_SIZE, syncLanding } from '#db/scripts/sync/sync-landing.ts';
import type { TmdbFilm } from '#db/scripts/sync/lib/tmdb-film.ts';
import { db } from '#lib/server/db.ts';

const quiet = { delayMs: 0, log: () => {} };
const MAJOR = ['Universal Pictures'];
const INDIE = ['A24'];

/** A film with a Bechdel Test rating unless `rated` is false; `n` is its TMDB id and orders it. */
async function film(
	n: number,
	{ popularity = 1000 - n, rated = true }: { popularity?: number | null; rated?: boolean } = {}
) {
	const [row] = await db
		.insert(titles)
		.values({
			kind: 'movie',
			title: `F${n}`,
			cleanTitle: `f${n}`,
			tmdbId: n,
			imdbId: `tt${n}`,
			popularity
		})
		.returning();
	if (rated) await db.insert(titleBechdel).values({ titleId: row.id, bechdelId: n, rating: 3 });
}

const details =
	(byId: Record<number, Partial<TmdbFilm> | null> = {}) =>
	async (id: number): Promise<TmdbFilm | null> =>
		byId[id] === null
			? null
			: {
					title: `T${id}`,
					releaseDate: null,
					backdropPath: `/${id}.jpg`,
					companies: MAJOR,
					adult: false,
					...byId[id]
				};

async function stored(list: 'popular' | 'independent') {
	const rows = await db
		.select({ title: titles.title, position: landingFilms.position })
		.from(landingFilms)
		.innerJoin(titles, eq(titles.id, landingFilms.titleId))
		.where(eq(landingFilms.list, list))
		.orderBy(asc(landingFilms.position));
	expect(rows.map((r) => r.position)).toEqual(rows.map((_, i) => i));
	return rows.map((r) => r.title);
}

describe('syncLanding', () => {
	it('lists the most popular films, then the next ones with no major studio', async () => {
		for (let n = 1; n <= LANDING_LIST_SIZE + 4; n++) await film(n);
		const indie = LANDING_LIST_SIZE + 2;
		const unknown = LANDING_LIST_SIZE + 3;
		await syncLanding(
			db,
			// Film 1 is independent too, but already popular; one film lists no company.
			details({
				1: { companies: INDIE },
				[indie]: { companies: INDIE },
				[unknown]: { companies: [] }
			}),
			quiet
		);
		expect(await stored('popular')).toEqual(
			Array.from({ length: LANDING_LIST_SIZE }, (_, i) => `F${i + 1}`)
		);
		expect(await stored('independent')).toEqual([`F${indie}`]);
	});

	it('skips films without a rating, a score, a backdrop or a TMDB page, and adult films', async () => {
		await film(1, { rated: false });
		await film(2, { popularity: null });
		for (const n of [3, 4, 5, 6]) await film(n);
		await syncLanding(
			db,
			details({ 3: { backdropPath: null }, 4: null, 5: { adult: true } }),
			quiet
		);
		expect(await stored('popular')).toEqual(['F6']);
	});

	it("stores TMDB's title and release date, which the film's own page matches on", async () => {
		await film(1);
		await syncLanding(db, details({ 1: { title: 'Le T', releaseDate: '2001-02-03' } }), quiet);
		const [row] = await db.select().from(landingFilms);
		expect(row).toMatchObject({ title: 'Le T', releaseDate: '2001-02-03', backdropPath: '/1.jpg' });
	});

	it('fills both lists, over several statements, and then stops asking TMDB', async () => {
		for (let n = 1; n <= LANDING_LIST_SIZE * 2 + 5; n++) await film(n);
		const asked: number[] = [];
		const lookUp = details();
		await syncLanding(
			db,
			async (id) => {
				asked.push(id);
				return { ...(await lookUp(id))!, companies: INDIE };
			},
			quiet
		);
		expect(asked).toHaveLength(LANDING_LIST_SIZE * 2);
		expect(await stored('popular')).toHaveLength(LANDING_LIST_SIZE);
		expect(await stored('independent')).toHaveLength(LANDING_LIST_SIZE);
	});

	it('replaces the lists on the next run, and keeps them when no film qualifies or TMDB fails', async () => {
		await film(1);
		await film(2);
		await syncLanding(db, details(), quiet);
		await syncLanding(db, details({ 1: null }), quiet);
		expect(await stored('popular')).toEqual(['F2']);

		await syncLanding(db, async () => null, quiet);
		expect(await stored('popular')).toEqual(['F2']);

		const failing = async () => {
			throw new Error('TMDB is down');
		};
		await expect(syncLanding(db, failing, quiet)).rejects.toThrow('TMDB is down');
		expect(await stored('popular')).toEqual(['F2']);
	});
});
