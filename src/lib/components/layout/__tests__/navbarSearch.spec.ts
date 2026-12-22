import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const goto = vi.hoisted(() => vi.fn());
vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/state', () => ({ navigating: { to: null } }));
vi.mock('$app/env/public', () => ({ PUBLIC_TMDB_IMAGE_URL: '/img/tmdb' }));
vi.mock('$app/paths', () => ({
	resolve: (route: string, params: Record<string, string>) =>
		route.replace(/\[(\w+)\]/, (_, key) => params[key])
}));

const { default: NavbarSearch } = await import('../navbarSearch.svelte');

const field = () => screen.queryByRole('combobox');
const film = (id: number, title: string) => ({
	id,
	title,
	posterPath: null,
	releaseYear: '1999',
	mediaType: 'movie'
});

// jsdom lays nothing out, so it has no scrollIntoView.
Element.prototype.scrollIntoView ??= () => {};

beforeEach(() => {
	goto.mockReset();
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => Response.json({ results: [film(603, 'The Matrix'), film(604, 'Reloaded')] }))
	);
});

async function openAndType() {
	await fireEvent.click(screen.getByRole('button', { name: 'Search' }));
	await fireEvent.input(field()!, { target: { value: 'matrix' } });
	await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2), { timeout: 2000 });
}

describe('navbarSearch', () => {
	it('is an icon until opened, and the icon gives the field the focus', async () => {
		render(NavbarSearch);
		expect(field()).toBeNull();
		await fireEvent.click(screen.getByRole('button', { name: 'Search' }));
		await waitFor(() => expect(document.activeElement).toBe(field()));
	});

	it('has its field from the start where it is prominent', () => {
		render(NavbarSearch, { prominent: true });
		expect(field()).not.toBeNull();
	});

	it('Enter opens the first result when no row is highlighted, else the highlighted one', async () => {
		render(NavbarSearch);
		await openAndType();
		await fireEvent.keyDown(field()!, { key: 'Enter' });
		expect(goto).toHaveBeenLastCalledWith('/movie/603');
		await fireEvent.keyDown(field()!, { key: 'ArrowDown' });
		await fireEvent.keyDown(field()!, { key: 'ArrowDown' });
		await fireEvent.keyDown(field()!, { key: 'Enter' });
		expect(goto).toHaveBeenLastCalledWith('/movie/604');
	});

	it.each([
		['Escape in the empty field', () => fireEvent.keyDown(field()!, { key: 'Escape' })],
		['the close button', () => fireEvent.click(screen.getByLabelText('Close search'))]
	])('%s folds it and gives the focus back to the icon', async (_, act) => {
		render(NavbarSearch);
		await fireEvent.click(screen.getByRole('button', { name: 'Search' }));
		await tick();
		await act();
		await waitFor(() =>
			expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Search' }))
		);
		expect(field()).toBeNull();
	});

	it('closes the results when the focus moves out of it', async () => {
		render(NavbarSearch);
		await openAndType();
		const outside = document.body.appendChild(document.createElement('button'));
		await fireEvent.focusOut(field()!, { relatedTarget: outside });
		expect(screen.queryByRole('listbox')).toBeNull();
		outside.remove();
	});
});
