import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LandingFilm, LandingLists } from '#lib/media/types/landing.ts';
import type * as KeptLists from '../keptLists.ts';

const env = vi.hoisted(() => ({ browser: true }));
vi.mock('$app/env', () => env);

const draw = (tmdbId: number): LandingLists => ({
	popular: [{ tmdbId } as LandingFilm],
	independent: []
});
const none: LandingLists = { popular: [], independent: [] };

describe('keepLists', () => {
	let keepLists: typeof KeptLists.keepLists;

	// A fresh module is what a full page load gives the tab.
	beforeEach(async () => {
		env.browser = true;
		vi.resetModules();
		({ keepLists } = await import('../keptLists.ts'));
	});

	it('keeps the first films over a later draw, and over a load that failed', () => {
		const first = draw(1);
		expect(keepLists(first)).toBe(first);
		expect(keepLists(draw(2))).toBe(first);
		expect(keepLists(none)).toBe(first);
	});

	it('does not keep an empty answer', () => {
		expect(keepLists(none)).toBe(none);
		const later = draw(1);
		expect(keepLists(later)).toBe(later);
	});

	it('keeps nothing on the server, where readers share the memory', () => {
		env.browser = false;
		keepLists(draw(1));
		const second = draw(2);
		expect(keepLists(second)).toBe(second);
	});
});
