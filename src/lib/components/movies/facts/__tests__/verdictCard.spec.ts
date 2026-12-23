import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { VerdictCardView } from '#lib/media/utils/verdictCard.ts';
import VerdictCard from '../verdictCard.svelte';

const card: VerdictCardView = {
	axis: 'Content safety',
	label: 'Harmful content',
	tone: 'danger',
	busy: false,
	reasons: [{ label: 'Rape on screen', tone: 'danger' }],
	more: 0,
	last: null
};

afterEach(cleanup);

describe('VerdictCard', () => {
	it('reads the axis and the rating as one heading', () => {
		render(VerdictCard, { card });
		expect(screen.getByRole('heading', { name: 'Content safety: Harmful content' })).toBeTruthy();
	});

	it('links the concerns it leaves out to the Unconsenting Media row', () => {
		render(VerdictCard, { card: { ...card, more: 3 } });
		const link = screen.getByRole('link', { name: '3 more concerns' });
		expect(link.getAttribute('href')).toBe('#unconsenting');
	});

	it('says in words what a figure’s marker shows', () => {
		const { container } = render(VerdictCard, {
			card: { ...card, reasons: [{ label: 'Women in cast', value: '41%', tone: 'warn' }] }
		});
		const text = container.querySelector('li')!.textContent.replace(/\s+/g, ' ').trim();
		expect(text).toBe('Women in cast 41% (mixed)');
	});

	it('is busy only while a source is loading', async () => {
		const { container, rerender } = render(VerdictCard, { card: { ...card, busy: true } });
		expect(container.querySelector('[aria-busy="true"]')).toBeTruthy();
		await rerender({ card });
		expect(container.querySelector('[aria-busy]')).toBeNull();
	});
});
