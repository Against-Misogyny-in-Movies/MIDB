import { describe, expect, test } from 'vitest';
import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';
import { dddStatus } from '#lib/media/utils/dddStatus.ts';

const tag: TriggerTag = {
	topicItemId: 1,
	topicId: 1,
	doesName: 'a dog dies',
	yesSum: 5,
	noSum: 1,
	comment: null,
	category: 'Animals',
	season: 2,
	episode: 1
};
const result = (tags: TriggerTag[], itemId: number | null = 1): DddResult => ({
	itemId,
	tags,
	isSeries: true
});

describe('dddStatus', () => {
	test('loading', () => {
		expect(dddStatus(null, 0)).toEqual({ state: 'loading', label: 'Loading content warnings' });
	});

	test('counts the visible warnings', () => {
		expect(dddStatus(result([tag]), 1)).toEqual({ state: 'warnings', label: '1 content warning' });
		expect(dddStatus(result([tag, tag]), 2).label).toBe('2 content warnings');
	});

	test('no entry is missing data, not an absence of warnings', () => {
		expect(dddStatus(result([], null), 0)).toEqual({
			state: 'missing',
			label: 'No content warning data'
		});
	});

	test('an entry with no warnings has none', () => {
		const none = { state: 'none', label: 'No content warnings' };
		expect(dddStatus(result([]), 0)).toEqual(none);
		expect(dddStatus(result([]), 0, true)).toEqual(none);
	});

	test('a picked season with none speaks for the selection only', () => {
		expect(dddStatus(result([tag]), 0, true)).toEqual({
			state: 'noneSelected',
			label: 'No content warnings for this selection'
		});
	});

	test('warnings that the selection hides are by episode', () => {
		expect(dddStatus(result([tag]), 0)).toEqual({
			state: 'byEpisode',
			label: 'Content warnings by episode'
		});
	});
});
