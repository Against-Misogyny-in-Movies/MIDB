import { render, screen } from '@testing-library/svelte';
import { afterEach, describe, it, expect } from 'vitest';
import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';

const look = { icon: 'ri-chat-3-fill', hue: 'var(--src-bechdel)' };

const props = {
	...look,
	id: 'bechdel',
	title: 'Passes the Bechdel Test',
	source: 'BechdelTest.com',
	sourceLabel: 'BechdelTest.com',
	sourceHref: 'https://bechdeltest.com/view/1',
	children: (() => {}) as never
};

describe('SourceRow freshness', () => {
	it('shows the sync date beside the source link', () => {
		render(SourceRow, { ...props, updatedAt: '2026-11-12T09:30:00.000Z' });
		const date = screen.getByText('Updated 12/11/2026');
		expect(date.getAttribute('datetime')).toBe('2026-11-12T09:30:00.000Z');
		expect(screen.getByText('Source: BechdelTest.com')).toBeTruthy();
	});

	it('shows nothing when no sync is recorded', () => {
		render(SourceRow, { ...props, updatedAt: null });
		expect(screen.queryByText(/Updated/)).toBeNull();
	});

	it('shows nothing without a source link', () => {
		render(SourceRow, {
			...look,
			id: 'unconsenting',
			title: '2 possible matches',
			source: 'Unconsenting Media',
			updatedAt: '2026-11-12T09:30:00.000Z',
			children: (() => {}) as never
		});
		expect(screen.queryByText(/Updated/)).toBeNull();
	});
});

describe('SourceRow open on hash', () => {
	const section = {
		...look,
		title: 'Linked',
		id: 'linked',
		source: 'TMDB',
		children: (() => {}) as never
	};

	afterEach(() => {
		window.location.hash = '';
	});

	it('stays closed without a matching hash', () => {
		const { container } = render(SourceRow, section);
		expect(container.querySelector('details')!.open).toBe(false);
	});

	it('opens on mount when the hash matches', () => {
		window.location.hash = '#linked';
		const { container } = render(SourceRow, section);
		expect(container.querySelector('details')!.open).toBe(true);
	});

	it('opens when the hash changes to it', async () => {
		const { container } = render(SourceRow, section);
		window.location.hash = '#linked';
		window.dispatchEvent(new HashChangeEvent('hashchange'));
		expect(container.querySelector('details')!.open).toBe(true);
	});

	it('opens again on a click of a link to the hash the page is already on', async () => {
		window.location.hash = '#linked';
		const { container } = render(SourceRow, section);
		const el = container.querySelector('details')!;
		el.open = false;
		const link = document.createElement('a');
		link.href = '#linked';
		document.body.appendChild(link);
		link.click();
		link.remove();
		expect(el.open).toBe(true);
	});

	it('ignores the hash of another row', () => {
		window.location.hash = '#linked-too';
		const { container } = render(SourceRow, section);
		expect(container.querySelector('details')!.open).toBe(false);
	});

	it('marks the details busy', () => {
		const { container } = render(SourceRow, { ...section, busy: true });
		expect(container.querySelector('details')!.getAttribute('aria-busy')).toBe('true');
	});

	it('a row without evidence has its id and text and nothing to open', () => {
		const { container } = render(SourceRow, {
			...look,
			id: 'gender',
			title: 'No cast or crew data',
			source: 'TMDB'
		});
		expect(container.querySelector('details')).toBeNull();
		expect(container.querySelector('#gender')!.textContent).toContain('No cast or crew data');
	});
});
