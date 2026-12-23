import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import type { LandingFilm } from '#lib/media/types/landing.ts';
import FilmFinding from '../filmFinding.svelte';

vi.mock('$app/env/public', () => ({ PUBLIC_TMDB_IMAGE_URL: '/img/tmdb' }));

// jsdom has no matchMedia, which `prefersReducedMotion` reads when its module loads.
vi.hoisted(() => {
	window.matchMedia ??= (media) =>
		Object.assign(new EventTarget(), { matches: false, media }) as MediaQueryList;
});

const film = (tmdbId: number, title: string): LandingFilm => ({
	title,
	tmdbId,
	backdropPath: `/${tmdbId}.jpg`,
	bechdelRating: 3,
	umConcerns: 0,
	dddSexualViolence: false,
	safety: { tier: 'safe', label: 'Safer to watch' }
});
const lists = {
	popular: [film(1, 'One'), film(2, 'Two')],
	independent: [film(3, 'Three'), film(4, 'Four')]
};

const sentence = () => document.querySelector('.finding p.active')!;
const progress = () => document.querySelector('.progress')!;
const card = (name: RegExp) => screen.getByRole('button', { name });
const tab = (name: string) => screen.getByRole('link', { name });

describe('filmFinding', () => {
	it('opens on the first popular film: its finding, linked to its page', () => {
		render(FilmFinding, { lists });
		expect(sentence().textContent?.replace(/\s+/g, ' ').trim()).toBe(
			'One has no sexual violence concerns and passes the Bechdel Test.'
		);
		expect(
			within(sentence() as HTMLElement)
				.getByRole('link')
				.getAttribute('href')
		).toBe('/movie/1');
		expect(card(/^One/).getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('MIDB checks films');
	});

	it('moves on when the bar has filled, and wraps, without announcing it', async () => {
		render(FilmFinding, { lists });
		await fireEvent.animationEnd(progress());
		expect(sentence().textContent).toContain('Two');
		await fireEvent.animationEnd(progress());
		expect(sentence().textContent).toContain('One');
		expect(document.querySelector('.finding')?.getAttribute('aria-live')).toBe('off');
	});

	it('keeps and announces a picked film, and turns the rotation off', async () => {
		render(FilmFinding, { lists });
		await fireEvent.click(card(/^Two/));
		expect(sentence().textContent).toContain('Two');
		expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
		expect(progress().classList).not.toContain('running');
		expect(document.querySelector('.finding')?.getAttribute('aria-live')).toBe('polite');
	});

	it('opens the list the URL names, and links to each', () => {
		render(FilmFinding, { lists, list: 'independent' });
		expect(sentence().textContent).toContain('Three');
		expect(screen.queryByRole('button', { name: /^One/ })).toBeNull();
		expect(tab('Popular').getAttribute('href')).toBe('/');
		expect(tab('Popular').getAttribute('aria-current')).toBeNull();
		expect(tab('Independent').getAttribute('href')).toBe('/?list=independent');
		expect(tab('Independent').getAttribute('aria-current')).toBe('true');
	});

	it('opens each list on its first film when the URL changes, back included', async () => {
		const { rerender } = render(FilmFinding, { lists });
		await fireEvent.click(card(/^Two/));
		await rerender({ list: 'independent' });
		expect(sentence().textContent).toContain('Three');
		await rerender({ list: null });
		expect(sentence().textContent).toContain('One');
	});

	it.each(['', 'other', 'constructor'])('opens on Popular for ?list=%s', (list) => {
		render(FilmFinding, { lists, list });
		expect(sentence().textContent).toContain('One');
	});

	it('holds while a mouse, not a touch, is on the films', async () => {
		render(FilmFinding, { lists });
		const strip = document.querySelector('.strip')!;
		await fireEvent.pointerEnter(strip, { pointerType: 'touch' });
		expect(progress().classList).not.toContain('paused');
		await fireEvent.pointerEnter(strip, { pointerType: 'mouse' });
		expect(progress().classList).toContain('paused');
		await fireEvent.pointerLeave(strip, { pointerType: 'mouse' });
		expect(progress().classList).not.toContain('paused');
	});

	it('offers no toggle for one list, and opens on it', () => {
		render(FilmFinding, { lists: { popular: [], independent: lists.independent } });
		expect(sentence().textContent).toContain('Three');
		expect(screen.queryByRole('link', { name: 'Independent' })).toBeNull();
	});

	it('shows the heading alone without films', () => {
		render(FilmFinding, { lists: { popular: [], independent: [] } });
		expect(screen.getByTestId('hero-headline').tagName).toBe('H1');
		expect(screen.queryByRole('switch')).toBeNull();
	});
});
