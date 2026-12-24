import { render } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import Page from '../+page.svelte';
import { AVATAR_CREDITS } from '#lib/media/utils/avatarCredits.ts';
import { AVATAR_KEYS } from '#lib/media/utils/avatars.ts';
import {
	BURST_COUNT,
	BURST_WINDOW_HOURS,
	NEW_ACCOUNT_DAYS,
	NEW_ACCOUNT_REPORT_MAX,
	COMMUNITY_REPORT_MIN,
	REPORT_ACCOUNT_MIN_AGE_DAYS
} from '#lib/media/utils/communityReports.ts';
import {
	MODERATION_RULE_LABELS,
	MODERATION_RULE_MEANINGS,
	moderationRule
} from '#lib/media/utils/comments.ts';

import '@testing-library/jest-dom';

describe('Methodology, community reports', () => {
	const section = () => {
		const { container } = render(Page);
		return container.querySelector<HTMLElement>('#community-reports');
	};

	it('renders the section the title page links to', () => {
		const el = section();
		expect(el).toBeTruthy();
		expect(el?.querySelector('h2')?.textContent).toBe('MIDB community reports');
	});

	it('states the thresholds from the shared constants', () => {
		const text = (section()?.textContent ?? '').replace(/\s+/g, ' ');
		expect(text).toContain(`${REPORT_ACCOUNT_MIN_AGE_DAYS} days old`);
		expect(text).toContain(`once ${COMMUNITY_REPORT_MIN} reports count`);
		expect(text).toContain(`${BURST_COUNT} or more reports on one title`);
		expect(text).toContain(`within ${BURST_WINDOW_HOURS} hours`);
		expect(text).toContain(`under ${NEW_ACCOUNT_DAYS} days old`);
		expect(text).toContain(`more than ${NEW_ACCOUNT_REPORT_MAX} reports`);
	});

	it('states that staff reports count at once, naming the shared staff roles', () => {
		const text = (section()?.textContent ?? '').replace(/\s+/g, ' ');
		expect(text).toContain(
			'reports from moderators and administrators count at once and are never held'
		);
	});

	it('has a nav entry for the section', () => {
		const { container } = render(Page);
		expect(container.querySelector('a[href="#community-reports"]')).toBeTruthy();
	});
});

describe('Methodology, comment rules', () => {
	const section = () => render(Page).container.querySelector<HTMLElement>('#comment-rules');

	it('lists every rule with its label and meaning, from the shared lists', () => {
		const el = section();
		expect(el?.querySelector('h2')?.textContent).toBe('Comment rules');
		expect([...(el?.querySelectorAll('dt') ?? [])].map((d) => d.textContent)).toEqual(
			moderationRule.map((rule) => MODERATION_RULE_LABELS[rule])
		);
		expect([...(el?.querySelectorAll('dd') ?? [])].map((d) => d.textContent)).toEqual(
			moderationRule.map((rule) => MODERATION_RULE_MEANINGS[rule])
		);
	});

	it('says only what the code does: who sees the rule, and that the check names none', () => {
		const text = (section()?.textContent ?? '').replace(/\s+/g, ' ');
		expect(text).toContain('The rule of a mute or a ban stays in the moderation log');
		expect(text).toContain('The automatic check gives its own reason and names no rule');
		expect(text).not.toMatch(/\byou\b/i);
		expect(text).not.toContain('—');
	});

	it('has a nav entry for the section', () => {
		const { container } = render(Page);
		expect(container.querySelector('a[href="#comment-rules"]')).toBeTruthy();
	});
});

describe('Methodology, avatars', () => {
	it('credits every source picture whose licence asks for it, with both links', () => {
		const items = [...render(Page).container.querySelectorAll<HTMLElement>('#avatars li')];
		expect(items).toHaveLength(AVATAR_CREDITS.length);
		for (const [i, credit] of AVATAR_CREDITS.entries()) {
			expect(AVATAR_KEYS.has(credit.key)).toBe(true);
			expect(items[i].textContent).toContain(credit.author);
			expect(items[i].textContent).toContain(credit.licence);
			expect(items[i].textContent?.includes('same licence')).toBe(credit.shareAlike);
			expect(items[i].querySelector('a')).toHaveAccessibleName(/^Source picture of \S+/);
			const links = [...items[i].querySelectorAll('a')].map((a) => a.getAttribute('href'));
			expect(links).toEqual([credit.href, credit.licenceHref]);
		}
	});

	it('has a nav entry for the section', () => {
		expect(render(Page).container.querySelector('a[href="#avatars"]')).toBeTruthy();
	});
});
