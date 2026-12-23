import { describe, expect, test } from 'vitest';
import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';
import { dddStatus } from '#lib/media/utils/dddStatus.ts';
import { UM_FLAGS, type UmFlagKey } from '#lib/media/utils/metrics.ts';
import {
	CONCERNS_BY_SEVERITY,
	scoreSafety,
	type RepVerdict,
	type VerdictSignal
} from '#lib/media/utils/verdict.ts';
import { representationCard, safetyCard } from '#lib/media/utils/verdictCard.ts';

const um = (...raised: UmFlagKey[]) =>
	Object.fromEntries(UM_FLAGS.map((f) => [f.key, raised.includes(f.key)])) as Record<
		UmFlagKey,
		boolean
	>;

const tag = (doesName: string, episode: number | null = null): TriggerTag => ({
	topicItemId: 1,
	topicId: 1,
	doesName,
	yesSum: 10,
	noSum: 0,
	comment: null,
	category: null,
	season: episode,
	episode
});
const ddd = (tags: TriggerTag[], itemId: number | null = 1): DddResult => ({
	itemId,
	tags,
	isSeries: false
});

const DDD_STATES: Record<string, DddResult | null> = {
	loading: null,
	missing: ddd([], null),
	none: ddd([]),
	other: ddd([tag('a dog dies')]),
	escalating: ddd([tag('someone is raped')])
};

function card(
	umData: Record<UmFlagKey, boolean> | null,
	result: DddResult | null,
	{
		umUnpicked = false,
		visible = result?.tags ?? [],
		scope = null
	}: { umUnpicked?: boolean; visible?: TriggerTag[]; scope?: string | null } = {}
) {
	const scored = result && { ...result, tags: visible };
	return safetyCard({
		verdict: scoreSafety(umData, scored),
		umData,
		umUnpicked,
		ddd: scored,
		allDdd: result,
		dddState: dddStatus(result, visible.length, scope !== null).state,
		scope
	});
}
const lines = (c: ReturnType<typeof card>) => [
	...c.reasons.map((r) => r.label),
	...(c.more ? [`+${c.more}`] : []),
	...(c.last ? [c.last.label] : [])
];

describe('safetyCard', () => {
	test('Does the Dog Die answering never changes the number of lines', () => {
		const keys = CONCERNS_BY_SEVERITY.map((c) => c.key);
		for (const entry of [null, um(), ...keys.map((_, i) => um(...keys.slice(0, i + 1)))]) {
			const counts = Object.values(DDD_STATES).map((result) => lines(card(entry, result)).length);
			expect(new Set(counts).size).toBe(1);
		}
	});

	test('lists up to four concerns, and three with a link past that', () => {
		const keys = CONCERNS_BY_SEVERITY.map((c) => c.key);
		const four = card(um(...keys.slice(0, 4)), DDD_STATES.none);
		expect([four.reasons.length, four.more]).toEqual([4, 0]);
		const five = card(um(...keys.slice(0, 5)), DDD_STATES.none);
		expect([five.reasons.length, five.more]).toEqual([3, 2]);
	});

	test('the most severe concern comes first, whatever the order of the flags', () => {
		const c = card(um('sexHarOnScrn', 'rapeOnScreen'), DDD_STATES.none);
		expect(c.reasons).toEqual([
			{ label: 'Rape on screen', tone: 'danger' },
			{ label: 'Sexual harassment on screen', tone: 'warn' }
		]);
	});

	test('every line is short enough for one line on a phone', () => {
		const labels = CONCERNS_BY_SEVERITY.map((c) => card(um(c.key), null).reasons[0].label);
		expect(Math.max(...labels.map((l) => l.length))).toBeLessThanOrEqual(36);
	});

	test('a harmful concern is rated before Does the Dog Die answers', () => {
		const c = card(um('rapeOnScreen'), null);
		expect(c).toMatchObject({ label: 'Harmful content', tone: 'danger', busy: true });
		expect(c.last?.label).toBe('Waiting for Does the Dog Die.');
	});

	test('without a concern the rating waits for both sources', () => {
		for (const entry of [null, um()]) {
			expect(card(entry, null)).toMatchObject({ label: 'Checking', tone: 'neutral', busy: true });
		}
		expect(card(um(), DDD_STATES.none)).toMatchObject({ label: 'Safer to watch', busy: false });
	});

	test('a sexual violence warning is named as a reason', () => {
		const warning = { label: 'Does the Dog Die: sexual violence', tone: 'danger' };
		expect(card(um('sexHarOnScrn'), DDD_STATES.escalating)).toMatchObject({
			label: 'Harmful content',
			last: warning
		});
		expect(card(null, DDD_STATES.escalating)).toMatchObject({
			reasons: [{ ...warning, late: true }],
			last: { label: 'No data from Unconsenting Media.' }
		});
	});

	test('says what is missing', () => {
		expect(lines(card(null, DDD_STATES.missing))).toEqual([
			'No data from Unconsenting Media.',
			'No data from Does the Dog Die.'
		]);
		expect(card(null, DDD_STATES.missing).label).toBe('Not enough data');
		expect(lines(card(um(), DDD_STATES.missing))).toEqual([
			'No sexual violence flagged',
			'No data from Does the Dog Die.'
		]);
		expect(lines(card(null, DDD_STATES.none, { umUnpicked: true }))).toEqual([
			'Unconsenting Media entry not picked.',
			'No warnings on Does the Dog Die.'
		]);
	});

	test('a series with warnings on episodes only says so', () => {
		const c = card(um(), ddd([tag('a dog dies', 1)]), { visible: [] });
		expect(c.last?.label).toBe('Does the Dog Die warns by episode.');
	});

	test('a sexual violence warning outside the rated episodes is never left out', () => {
		const series = tag('a dog dies');
		const result = ddd([series, tag('someone is raped', 4)]);
		for (const visible of [[], [series]]) {
			const c = card(um(), result, { visible });
			expect(lines(c)).toEqual([
				'No concerns on Unconsenting Media.',
				'Sexual violence in an episode'
			]);
			expect(c.last?.tone).toBe('warn');
		}
		expect(card(null, result, { visible: [series] }).last?.label).toBe(
			'Sexual violence in an episode'
		);
		expect(card(um('rapeOnScreen'), result, { visible: [series] }).last?.label).toBe(
			'Sexual violence in an episode'
		);
	});

	test('says what Does the Dog Die found when no warning is about sexual violence', () => {
		const other = tag('a dog dies');
		expect(card(um(), ddd([other])).last?.label).toBe('Does the Dog Die: no sexual violence');

		// A tie is listed on the page and does not count toward the rating.
		const tied = { ...tag('someone is raped'), yesSum: 3, noSum: 3 };
		const c = card(um(), ddd([other, tied]));
		expect(c.label).toBe('Safer to watch');
		expect(c.last).toMatchObject({ label: 'Sexual violence: tied votes', tone: 'neutral' });
	});

	test('names the season or episode a rating covers', () => {
		const result = ddd([tag('a dog dies', 4)]);
		const c = card(um(), result, { visible: [], scope: 'season 1' });
		expect(c.axis).toBe('Content safety, season 1');
		expect(c.last?.label).toBe('No warnings for this selection.');
	});
});

describe('representationCard', () => {
	const signal: VerdictSignal = { label: 'Women in cast', detail: '41%', tone: 'warn' };
	const verdict = (signals: VerdictSignal[], total: number): RepVerdict => ({
		axis: 'representation',
		tier: signals.length < 2 ? 'unknown' : 'mixed',
		label: 'Mixed representation',
		tone: 'warn',
		signals,
		signalsPresent: signals.length,
		signalsTotal: total
	});

	test('gives each signal its figure and nothing else when all are there', () => {
		const c = representationCard(verdict([signal, signal], 2));
		expect(c.reasons[0]).toEqual({ label: 'Women in cast', value: '41%', tone: 'warn' });
		expect(c.last).toBeNull();
	});

	test('says what is missing', () => {
		expect(representationCard(verdict([signal, signal], 4)).last?.label).toBe(
			'Based on 2 of 4 signals.'
		);
		expect(representationCard(verdict([], 4)).last?.label).toBe('No cast or crew gender on TMDB.');
	});
});
