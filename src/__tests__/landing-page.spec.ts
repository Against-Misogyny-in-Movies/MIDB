import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PUBLIC_NO_STORE, PUBLIC_PAGE } from '#lib/server/http/cache.ts';

// Plain functions, not `vi.fn`: the spy would track the rejected promise and report it as unhandled.
const data = vi.hoisted(() => ({ films: () => Promise.resolve<unknown>(undefined) }));
const COUNTS = { bechdelRatings: 1, umEntries: 2 };
vi.mock('#lib/server/data/catalogue.ts', () => ({ getCatalogueCounts: async () => COUNTS }));
vi.mock('#lib/server/data/landing-films.ts', () => ({ getLandingFilms: () => data.films() }));

const { load } = await import('../routes/+page.server');
const lists = { popular: ['film'], independent: [] };
const setHeaders = vi.fn();
const run = () => (load as unknown as (event: unknown) => Promise<unknown>)({ setHeaders });

describe('landing page load', () => {
	beforeEach(() => setHeaders.mockReset());

	it('lets the edge keep a complete page', async () => {
		data.films = async () => ({ lists, complete: true });
		expect(await run()).toEqual({ counts: COUNTS, lists });
		expect(setHeaders).toHaveBeenCalledExactlyOnceWith(PUBLIC_PAGE);
	});

	it('lets nothing keep a page whose films are incomplete', async () => {
		data.films = async () => ({ lists, complete: false });
		expect(await run()).toEqual({ counts: COUNTS, lists });
		expect(setHeaders).toHaveBeenCalledExactlyOnceWith(PUBLIC_NO_STORE);
	});

	it('renders without films or counts, kept by nothing, when the database fails', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		data.films = () => Promise.reject(new Error('D1 down'));
		expect(await run()).toEqual({ counts: null, lists: { popular: [], independent: [] } });
		expect(setHeaders).toHaveBeenCalledExactlyOnceWith(PUBLIC_NO_STORE);
		log.mockRestore();
	});
});
