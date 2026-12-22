import { render, screen, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { REP_META, SAFETY_META } from '#lib/media/utils/verdict.ts';
import VerdictCards from '../verdictCards.svelte';

const rows = (name: string) =>
	within(screen.getByRole('region', { name }))
		.getAllByRole('listitem')
		.map((row) => [
			row.querySelector('.badge')!.textContent.trim(),
			row.lastElementChild!.textContent,
			row.querySelector('.badge')!.className.match(/badge--(pos|mid|neg|neutral)/)?.[1]
		]);

describe('verdictCards', () => {
	it('explains the tiers in the words of the verdicts, best first', () => {
		render(VerdictCards);
		expect(rows('Content safety')).toEqual([
			['Safer to watch', SAFETY_META.safe.summary, 'pos'],
			['Watch with caution', SAFETY_META.caution.summary, 'mid'],
			['Harmful content', SAFETY_META.harmful.summary, 'neg']
		]);
		expect(rows('Representation')).toEqual([
			['Strong', REP_META.strong.summary, 'pos'],
			['Mixed', REP_META.mixed.summary, 'mid'],
			['Poor', REP_META.poor.summary, 'neg']
		]);
	});
});
