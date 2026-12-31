import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';
import { dddStatus } from '#lib/media/utils/dddStatus.ts';
import DddMetricSection from '../dddMetricSection.svelte';

const tag: TriggerTag = {
	topicItemId: 1,
	topicId: 1,
	doesName: 'a dog dies',
	yesSum: 5,
	noSum: 1,
	comment: null,
	category: 'Animals',
	season: null,
	episode: null
};
const result: DddResult = { itemId: 1, tags: [tag], isSeries: false };

afterEach(cleanup);

const props = (ddd: DddResult | null, visibleTags: TriggerTag[]) => ({
	ddd,
	visibleTags,
	status: dddStatus(ddd, visibleTags.length)
});

function details(ddd: DddResult | null, visibleTags: TriggerTag[]) {
	const { container } = render(DddMetricSection, props(ddd, visibleTags));
	return container.querySelector('details')!;
}

describe('DddMetricSection', () => {
	it('starts closed while loading, with the skeleton inside', () => {
		const el = details(null, []);
		expect(el.open).toBe(false);
		expect(el.textContent).toContain('Loading content warnings');
		expect(el.querySelector('.skeleton')).toBeTruthy();
	});

	it('names the loading skeleton as a status', () => {
		const status = details(null, []).querySelector('.skeleton')!;
		expect(status.getAttribute('role')).toBe('status');
		expect(status.textContent).toContain('Loading warnings');
	});

	it('starts closed with warnings', () => {
		const el = details(result, [tag]);
		expect(el.open).toBe(false);
		expect(el.textContent).toContain('1 content warning');
	});

	it('starts closed with no warnings', () => {
		const el = details({ ...result, tags: [] }, []);
		expect(el.open).toBe(false);
		expect(el.textContent).toContain('No content warnings');
	});

	it('stays open when the reader opened it while loading and the data arrives empty', async () => {
		const { container, rerender } = render(DddMetricSection, props(null, []));
		const el = container.querySelector('details')!;
		el.open = true;
		await rerender(props({ ...result, tags: [] }, []));
		expect(el.open).toBe(true);
	});

	it('stays open when an episode switch empties the visible warnings', async () => {
		const { container, rerender } = render(DddMetricSection, props(result, [tag]));
		const el = container.querySelector('details')!;
		el.open = true;
		await rerender(props(result, []));
		expect(el.open).toBe(true);
	});

	it('carries the #ddd id on the details and marks it busy while loading', async () => {
		const { container, rerender } = render(DddMetricSection, props(null, []));
		const el = container.querySelector('details')!;
		expect(el.id).toBe('ddd');
		expect(el.getAttribute('aria-busy')).toBe('true');
		await rerender(props(result, [tag]));
		expect(el.hasAttribute('aria-busy')).toBe(false);
	});

	it('opens for the #ddd hash', async () => {
		window.location.hash = '#ddd';
		const el = details(result, [tag]);
		await Promise.resolve();
		expect(el.open).toBe(true);
		window.location.hash = '';
	});

	it('previews the first warnings and how many are left, hidden from screen readers', () => {
		const names = ['a dog dies', 'a cat dies', 'a horse dies', 'a bird dies'];
		const tags = names.map((doesName, i) => ({ ...tag, topicItemId: i, doesName }));
		const preview = details({ ...result, tags }, tags).querySelector('summary .preview')!;
		expect(preview.getAttribute('aria-hidden')).toBe('true');
		expect([...preview.querySelectorAll('.badge')].map((b) => b.textContent.trim())).toEqual(
			names.slice(0, 2)
		);
		// One badge on narrow screens, two on wide ones.
		expect(preview.querySelector('.rest.narrow')!.textContent).toBe('+3');
		expect(preview.querySelector('.rest.wide')!.textContent).toBe('+2');
	});

	it('keeps the preview’s place while loading and without warnings', () => {
		expect(details(null, []).querySelector('summary .preview')).toBeTruthy();
		cleanup();
		expect(details({ ...result, tags: [] }, []).querySelector('summary .preview')).toBeTruthy();
	});

	it('previews a warning on two episodes once, and counts both', () => {
		const tags = [1, 2].map((episode) => ({ ...tag, topicItemId: episode, season: 1, episode }));
		const preview = details({ ...result, tags, isSeries: true }, tags).querySelector('.preview')!;
		expect(preview.querySelectorAll('.badge')).toHaveLength(1);
		expect(preview.querySelector('.rest.wide')!.textContent).toBe('+1');
	});
});
