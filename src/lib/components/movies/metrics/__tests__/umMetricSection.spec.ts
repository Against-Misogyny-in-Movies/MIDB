import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UmEntry } from '#lib/media/types/um.ts';
import { umFlagCount } from '#lib/media/utils/metrics.ts';
import UmMetricSection from '../umMetricSection.svelte';

const entry = (over: Partial<UmEntry> = {}): UmEntry => ({
	umId: 836,
	cleanName: 'x',
	year: 2011,
	comment: null,
	noRape: false,
	rapeMenDisImp: false,
	sexHarOnScrn: false,
	sexAdultTeen: false,
	childSexAbuse: false,
	incest: false,
	attemptedRape: false,
	rapeOffScrn: false,
	rapeOnScreen: false,
	...over
});

const props = (umData: UmEntry | null, umCandidates: UmEntry[] = []) => ({
	umData,
	umCandidates,
	umFlagCount: umFlagCount(umData),
	hasUmCandidates: umData === null && umCandidates.length > 1,
	onselect: vi.fn()
});

afterEach(cleanup);

describe('UmMetricSection', () => {
	it('lists the raised flags, the most severe first, and names the rest in one line', () => {
		const { container } = render(
			UmMetricSection,
			props(entry({ sexHarOnScrn: true, rapeOnScreen: true }))
		);
		expect(container.querySelector('h3')!.textContent).toBe('2 sexual violence concerns');
		const rows = [...container.querySelectorAll('li')].map((li) => li.textContent?.trim());
		expect(rows).toEqual(['Rape on screen', 'Sexual harassment on screen']);
		const rest = screen.getByText(/^Not flagged:/).textContent;
		expect(rest).toContain('attempted rape');
		expect(rest).not.toContain('harassment');
		expect(container.querySelector('details')!.open).toBe(false);
	});

	it('keeps the scene notes hidden until the reader asks for them', async () => {
		render(UmMetricSection, props(entry({ rapeOnScreen: true, comment: 'The scene.' })));
		expect(screen.queryByText('The scene.')).toBeNull();
		await fireEvent.click(screen.getByRole('button', { name: /^Show scene notes/, hidden: true }));
		expect(screen.getByText('The scene.')).toBeTruthy();
	});

	it('is a plain row without an entry', () => {
		const { container } = render(UmMetricSection, props(null));
		expect(container.querySelector('details')).toBeNull();
		expect(container.querySelector('#unconsenting')!.textContent).toContain('No data');
	});

	it('is open while a pick is needed, and stays open on the picked entry', async () => {
		const candidates = [entry({ umId: 1 }), entry({ umId: 2, rapeOnScreen: true })];
		const p = props(null, candidates);
		const { container, rerender } = render(UmMetricSection, p);
		expect(container.querySelector('details')!.open).toBe(true);
		await fireEvent.click(container.querySelectorAll('button')[1]);
		expect(p.onselect).toHaveBeenCalledWith(candidates[1]);
		await rerender(props(candidates[1], candidates));
		expect(container.querySelector('h3')!.textContent).toBe('1 sexual violence concern');
		expect(container.querySelector('details')!.open).toBe(true);
	});
});
