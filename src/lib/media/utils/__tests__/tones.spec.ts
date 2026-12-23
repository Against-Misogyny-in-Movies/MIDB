import { describe, expect, test } from 'vitest';
import {
	bechdelTone,
	commentStatusTone,
	safetyTierTone,
	verdictBadgeTone
} from '#lib/media/utils/tones.ts';

describe('tones', () => {
	test('a verdict tone keeps its meaning on a badge', () => {
		expect((['success', 'warn', 'danger', 'neutral'] as const).map(verdictBadgeTone)).toEqual([
			'pos',
			'mid',
			'neg',
			'neutral'
		]);
	});

	test('commentStatusTone: awaiting review copper, rejected and hidden raspberry', () => {
		expect(
			(['pending', 'published', 'rejected', 'hidden', 'deleted'] as const).map(commentStatusTone)
		).toEqual(['mid', 'pos', 'neg', 'neg', 'neutral']);
	});

	test('bechdelTone follows the verdict mapping', () => {
		expect([3, 2, 1, 0].map(bechdelTone)).toEqual(['pos', 'mid', 'neg', 'neg']);
	});

	test('safetyTierTone', () => {
		expect(
			['safe', 'caution', 'harmful', 'unknown', null].map((t) => safetyTierTone(t as never))
		).toEqual(['pos', 'mid', 'neg', 'neutral', 'neutral']);
	});
});
