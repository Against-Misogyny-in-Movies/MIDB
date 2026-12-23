import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { umFlagColumns } from '#db/schema/columns.ts';
import { landingFilms } from '#db/schema/landing.ts';
import { titleBechdel, titleUm, umSource } from '#db/schema/sources.ts';
import { titles } from '#db/schema/titles.ts';
import type { LandingFilm } from '#lib/media/types/landing.ts';
import { clearCache } from '#lib/server/cache/index.ts';
import { getLandingFilms, REEL_SIZE } from '#lib/server/data/landing-films.ts';
import { db } from '#lib/server/db.ts';

type Flags = Record<keyof ReturnType<typeof umFlagColumns>, boolean>;
const FLAGS = Object.fromEntries(Object.keys(umFlagColumns()).map((k) => [k, false])) as Flags;

beforeEach(async () => {
	await clearCache();
});

let n = 0;
async function listed(
	list: 'popular' | 'independent',
	position: number,
	{
		rating = 3,
		um,
		title = `Film ${++n}`
	}: { rating?: number | null; um?: Partial<Flags>; title?: string } = {}
) {
	const id = ++n;
	const [row] = await db
		.insert(titles)
		.values({
			kind: 'movie',
			title,
			cleanTitle: title.toLowerCase(),
			year: 2000,
			tmdbId: id,
			imdbId: `tt${id}`
		})
		.returning();
	if (rating !== null)
		await db.insert(titleBechdel).values({ titleId: row.id, bechdelId: id, rating });
	if (um) {
		await db
			.insert(umSource)
			.values({ umId: id, cleanName: title, cleanTitleKey: `bound ${id}`, ...FLAGS, ...um });
		await db.insert(titleUm).values({ titleId: row.id, umId: id });
	}
	await db.insert(landingFilms).values({
		list,
		position,
		titleId: row.id,
		title,
		releaseDate: '2000-05-01',
		backdropPath: `/${id}.jpg`
	});
	return id;
}

/** The films by title, because their order is random. */
const byTitle = (films: LandingFilm[]) => films.toSorted((a, b) => a.title.localeCompare(b.title));

describe('getLandingFilms', () => {
	it('returns the films of each list, with the ratings and the verdict', async () => {
		await listed('popular', 1, { title: 'Second' });
		const first = await listed('popular', 0, {
			title: 'First',
			rating: null,
			um: { rapeMenDisImp: true, rapeOnScreen: true }
		});
		await listed('independent', 0, { title: 'Indie', rating: 1, um: {} });

		const lists = await getLandingFilms();
		const popular = byTitle(lists.popular);
		expect(popular.map((f) => f.title)).toEqual(['First', 'Second']);
		expect(popular[0]).toEqual({
			title: 'First',
			tmdbId: first,
			backdropPath: `/${first}.jpg`,
			bechdelRating: null,
			umConcerns: 2,
			safety: { tier: 'harmful', label: 'Harmful content' }
		});
		expect(popular[1]).toMatchObject({ umConcerns: null, safety: { tier: 'unknown' } });
		expect(lists.independent[0]).toMatchObject({ umConcerns: 0, safety: { tier: 'safe' } });
	});

	it('takes the verdict from Unconsenting Media alone', async () => {
		const outside = vi.spyOn(globalThis, 'fetch');
		await listed('popular', 0, { title: 'A', um: { rapeOnScreen: true } });
		await listed('popular', 1, { title: 'B', um: { sexAdultTeen: true } });
		await listed('popular', 2, { title: 'C', um: {} });
		await listed('popular', 3, { title: 'D' });
		const { popular } = await getLandingFilms();
		expect(byTitle(popular).map((f) => f.safety.label)).toEqual([
			'Harmful content',
			'Watch with caution',
			'Safer to watch',
			'Not enough data'
		]);
		expect(outside).not.toHaveBeenCalled();
		outside.mockRestore();
	});

	it('shows REEL_SIZE films', async () => {
		for (let i = 0; i < REEL_SIZE + 2; i++) await listed('popular', i);
		expect((await getLandingFilms()).popular).toHaveLength(REEL_SIZE);
	});

	it('draws different films on each call, none twice in one draw', async () => {
		for (let i = 0; i < REEL_SIZE * 3; i++) await listed('popular', i);
		const seen = new Set<number>();
		for (let call = 0; call < 20; call++) {
			const ids = (await getLandingFilms()).popular.map((f) => f.tmdbId);
			expect(new Set(ids).size).toBe(REEL_SIZE);
			ids.forEach((id) => seen.add(id));
		}
		expect(seen.size).toBeGreaterThan(REEL_SIZE);
	});

	it.each([
		['bound to the film', true],
		['matched when read', false]
	])('shows within the hour an entry the sync has added, %s', async (_, bind) => {
		const id = await listed('popular', 0, { title: 'Late' });
		expect((await getLandingFilms()).popular[0].umConcerns).toBeNull();

		await db.insert(umSource).values({
			umId: 9200,
			cleanName: 'x',
			cleanTitleKey: bind ? 'other' : 'late',
			year: 2000,
			...FLAGS,
			rapeOnScreen: true
		});
		const [row] = await db.select().from(titles).where(eq(titles.tmdbId, id));
		if (bind) await db.insert(titleUm).values({ titleId: row.id, umId: 9200 });

		const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61 * 60 * 1000);
		try {
			const [film] = (await getLandingFilms()).popular;
			expect(film).toMatchObject({ umConcerns: 1, safety: { tier: 'harmful' } });
		} finally {
			now.mockRestore();
		}
	});

	it('draws another film for each one it cannot show', async () => {
		for (let i = 0; i < REEL_SIZE; i++) await listed('popular', i, { rating: null });
		for (let i = 0; i < REEL_SIZE; i++) await listed('popular', REEL_SIZE + i);
		expect((await getLandingFilms()).popular).toHaveLength(REEL_SIZE);
	});

	it('reads a lone unbound entry, and leaves out a film with several', async () => {
		const entry = { cleanName: 'x', ...FLAGS, sexAdultTeen: true };
		await db.insert(umSource).values([
			{ umId: 9001, cleanTitleKey: 'lone', year: 2000, ...entry },
			{ umId: 9002, cleanTitleKey: 'twins', year: 1999, ...entry },
			{ umId: 9003, cleanTitleKey: 'twins', year: 2001, ...entry }
		]);
		await listed('popular', 0, { title: 'Twins' });
		await listed('popular', 1, { title: 'Lone' });
		const { popular } = await getLandingFilms();
		expect(popular.map((f) => [f.title, f.umConcerns])).toEqual([['Lone', 1]]);
	});

	it('leaves out a film whose ratings are gone', async () => {
		await listed('popular', 0, { rating: null });
		await listed('popular', 1, { title: 'Rated' });
		expect((await getLandingFilms()).popular.map((f) => f.title)).toEqual(['Rated']);
	});

	it("matches Unconsenting Media on TMDB's title, not the stored one", async () => {
		await db
			.insert(umSource)
			.values({ umId: 9100, cleanName: 'x', cleanTitleKey: 'tmdb name', year: 2000, ...FLAGS });
		await listed('popular', 0, { title: 'Other name' });
		await db.update(landingFilms).set({ title: 'TMDB Name' });
		const [film] = (await getLandingFilms()).popular;
		expect(film).toMatchObject({ title: 'TMDB Name', umConcerns: 0 });
	});

	it('is empty before the first sync, and read again after a minute', async () => {
		expect(await getLandingFilms()).toEqual({ popular: [], independent: [] });
		await listed('popular', 0);
		const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000);
		try {
			expect((await getLandingFilms()).popular).toHaveLength(1);
		} finally {
			now.mockRestore();
		}
	});
});
