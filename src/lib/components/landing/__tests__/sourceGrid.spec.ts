import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import SourceGrid from '../sourceGrid.svelte';

const figures = () =>
	screen
		.getAllByRole('listitem')
		.map((cell) => cell.querySelector('.figure')!.textContent.replace(/\s+/g, ' ').trim());

describe('sourceGrid', () => {
	it('leads with the stored totals, and with words for the sources read live', () => {
		render(SourceGrid, { counts: { bechdelRatings: 11052, umEntries: 13567 } });
		expect(figures()).toEqual([
			'11,052 films rated',
			'13,567 films and series',
			'Hundreds of trigger warnings',
			'Credits for films and series'
		]);
	});

	it('states no number when the totals are unknown', () => {
		render(SourceGrid, { counts: null });
		expect(figures().join()).not.toMatch(/\d|null|undefined/);
		expect(figures().slice(0, 2)).toEqual(['Films rated', 'Flags for films and series']);
	});

	it('names each link by the site it opens', () => {
		render(SourceGrid, { counts: null });
		expect(screen.getAllByRole('link').map((link) => link.textContent?.trim())).toEqual([
			'bechdeltest.com',
			'unconsentingmedia.org',
			'doesthedogdie.com',
			'themoviedb.org'
		]);
	});
});
