import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import BechdelSection from '../bechdelSection.svelte';

describe('bechdelSection', () => {
	it.each([
		[3, 'Passes the Bechdel Test'],
		[2, 'Scores 2 of 3 on the Bechdel Test'],
		[0, 'Scores 0 of 3 on the Bechdel Test']
	])('titles a rating of %i with its outcome', (rating, title) => {
		render(BechdelSection, { bechdel: { rating, bechdelId: 1 } });
		expect(screen.getByRole('heading', { name: title })).toBeTruthy();
		expect(screen.queryAllByText('(met)').length).toBe(rating);
	});

	it('says when a film has no rating', () => {
		render(BechdelSection, { bechdel: null });
		expect(screen.getByRole('heading', { name: 'No Bechdel Test rating' })).toBeTruthy();
	});
});
