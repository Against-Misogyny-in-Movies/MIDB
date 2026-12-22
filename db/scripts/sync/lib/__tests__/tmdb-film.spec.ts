import { describe, expect, it, vi } from 'vitest';
import { readTmdbFilm } from '../tmdb-film.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const read = (body: unknown, status?: number) => {
	const fetchImpl = vi.fn<typeof fetch>(async () => json(body, status));
	return { fetchImpl, film: readTmdbFilm(603, 'secret', { fetchImpl, retryDelayMs: 0 }) };
};
const FILM = {
	id: 603,
	title: 'Heat',
	release_date: '1995-12-15',
	adult: false,
	backdrop_path: '/a_B-1.jpg',
	production_companies: [{ id: 41077, name: 'A24', logo_path: null }]
};

describe('readTmdbFilm', () => {
	it('reads the backdrop and the company names, with the token', async () => {
		const { fetchImpl, film } = read(FILM);
		expect(await film).toEqual({
			title: 'Heat',
			releaseDate: '1995-12-15',
			backdropPath: '/a_B-1.jpg',
			companies: ['A24'],
			adult: false
		});
		const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
		expect(url).toMatch(/\/3\/movie\/603$/);
		expect(init.headers).toMatchObject({ Authorization: 'Bearer secret' });
	});

	it('has no backdrop when TMDB has none, or a path the image route would refuse', async () => {
		expect(await read({ ...FILM, backdrop_path: null }).film).toMatchObject({ backdropPath: null });
		expect(await read({ ...FILM, backdrop_path: '/../x.jpg' }).film).toMatchObject({
			backdropPath: null
		});
	});

	it('has no release date when TMDB sends an empty one', async () => {
		expect(await read({ ...FILM, release_date: '' }).film).toMatchObject({ releaseDate: null });
	});

	it('is null for an id TMDB no longer has', async () => {
		expect(await read({ status_code: 34 }, 404).film).toBeNull();
	});

	it('throws on an auth failure and on an answer that is not a film', async () => {
		await expect(read({}, 401).film).rejects.toThrow(/Could not read/);
		await expect(read({ ok: true }).film).rejects.toThrow(/not a film/);
	});
});
