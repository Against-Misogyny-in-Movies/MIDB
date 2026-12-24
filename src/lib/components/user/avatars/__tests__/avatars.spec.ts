import { readdirSync } from 'node:fs';
import { render, screen } from '@testing-library/svelte';
import { describe, expect, test } from 'vitest';
import Avatar from '#lib/components/user/avatars/Avatar.svelte';
import AvatarPicker from '#lib/components/user/avatars/AvatarPicker.svelte';
import { AVATAR_IMAGES } from '#lib/components/user/avatars/avatars.ts';
import { AVATAR_DEFS, AVATAR_KEYS } from '#lib/media/utils/avatars.ts';
import { FEMINIST_ICONS } from '#lib/media/utils/feminist-icons.ts';

import '@testing-library/jest-dom';

describe('avatar registry', () => {
	test('every avatar key has both portrait files, and no file is left over', () => {
		const files = readdirSync('src/lib/components/user/avatars/portraits').sort();
		expect(files).toEqual(
			[...AVATAR_KEYS].flatMap((key) => [`${key}-192.webp`, `${key}-96.webp`]).sort()
		);
		expect(AVATAR_KEYS.size).toBe(AVATAR_DEFS.length);
	});

	test('every avatar key maps to its own files', () => {
		for (const key of AVATAR_KEYS) {
			expect(AVATAR_IMAGES[key].src).toContain(`/${key}-192.webp`);
			expect(AVATAR_IMAGES[key].srcset).toMatch(
				new RegExp(`/${key}-96\\.webp\\S* 96w, \\S*/${key}-192\\.webp\\S* 192w$`)
			);
		}
	});

	test('every avatar figure is also in the username pool', () => {
		const iconName = (name: string) =>
			name
				.normalize('NFD')
				.replace(/[\u0300-\u036f']/g, '')
				.toLowerCase()
				.replaceAll(' ', '_');
		const pool: readonly string[] = FEMINIST_ICONS;
		for (const { name } of AVATAR_DEFS) expect(pool).toContain(iconName(name));
	});
});

describe('Component/Avatar', () => {
	test('a known key renders its portrait at the given size, hidden from assistive tech', () => {
		const img = render(Avatar, { avatarKey: 'kahlo', size: 28 }).container.querySelector('img')!;
		expect(img.src).toContain('/kahlo-192.webp');
		expect(img).toHaveAttribute('sizes', '28px');
		expect(img).toHaveAttribute('width', '28');
		expect(img).toHaveAttribute('height', '28');
		expect(img).toHaveAttribute('alt', '');
	});

	test('an unknown key and no key render the neutral default', () => {
		const unknown = render(Avatar, { avatarKey: 'nobody' }).container;
		const none = render(Avatar, { avatarKey: null }).container;
		for (const container of [unknown, none]) {
			expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
			expect(container.querySelector('img')).toBeNull();
		}
	});
});

describe('Component/AvatarPicker', () => {
	test('lists every avatar in AVATAR_DEFS order with its portrait', () => {
		const { container } = render(AvatarPicker, { value: 'truth' });
		const names = [...container.querySelectorAll('.avatar-name')].map((n) => n.textContent);
		expect(names).toEqual(AVATAR_DEFS.map((a) => a.name));
		const files = [...container.querySelectorAll('label img')].map((i) => i.getAttribute('src'));
		expect(files).toEqual(AVATAR_DEFS.map((a) => AVATAR_IMAGES[a.key].src));
		expect(screen.getByDisplayValue('truth')).toBeChecked();
	});

	test('ids stay unique across two pickers and every label points at its own input', () => {
		const first = render(AvatarPicker, { value: 'truth' }).container;
		const second = render(AvatarPicker, { value: null }).container;
		const inputs = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
		expect(inputs).toHaveLength(AVATAR_DEFS.length * 2);
		expect(new Set(inputs.map((i) => i.id)).size).toBe(inputs.length);

		// Each picker is its own radio group.
		const groupOf = (c: HTMLElement) => c.querySelector('input')!.name;
		expect(groupOf(first)).not.toBe(groupOf(second));

		for (const container of [first, second]) {
			for (const label of container.querySelectorAll('label')) {
				const input = container.querySelector(`#${CSS.escape(label.htmlFor)}`);
				expect(input).toBeInstanceOf(HTMLInputElement);
				expect((input as HTMLInputElement).labels?.[0]).toBe(label);
			}
		}

		// Clicking a label in the second picker checks its input and leaves the first alone.
		const [secondKahlo] = [...second.querySelectorAll('label')].filter((l) =>
			l.htmlFor.endsWith('-kahlo')
		);
		secondKahlo.click();
		expect(second.querySelector<HTMLInputElement>('input[value="kahlo"]')).toBeChecked();
		expect(first.querySelector<HTMLInputElement>('input[value="truth"]')).toBeChecked();
	});
});
