import { expect, test } from '@playwright/test';
import { removeLandingFilms, seedLandingFilm } from './support/db.ts';

test.describe('with films', () => {
	const FILMS = [
		{ list: 'popular', position: -2, tmdbId: 920001, title: 'Landing One' },
		{ list: 'popular', position: -1, tmdbId: 920002, title: 'Landing Two' },
		{ list: 'independent', position: -1, tmdbId: 920003, title: 'Landing Three' }
	] as const;

	test.beforeAll(() => FILMS.forEach(seedLandingFilm));
	test.afterAll(() => removeLandingFilms(FILMS.map((film) => film.tmdbId)));

	test('the reel changes the finding, which links to the film', async ({ page }) => {
		// An empty answer is cached for a minute, so the films may take that long to show. A local
		// cache can also still hold other films, so the test reads the names from the reel.
		test.setTimeout(100_000);
		const rotate = page.getByRole('switch', { name: 'Rotate films' });
		await expect(async () => {
			await page.goto('/');
			await expect(rotate).toBeVisible({ timeout: 2000 });
		}).toPass({ timeout: 90_000, intervals: [5000] });

		const violations: string[] = [];
		page.on('console', (message) => {
			if (message.text().includes('Content Security Policy')) violations.push(message.text());
		});
		await page.reload();

		const films = page.getByRole('region', { name: 'Films' }).getByRole('listitem');
		const nameOf = (index: number) => films.nth(index).locator('.name').innerText();
		// The sentence that is fading out is `inert`.
		const link = page.getByTestId('hero-headline').locator('p:not([inert])').getByRole('link');

		const second = await nameOf(1);
		await films.nth(1).getByRole('button').click();
		await expect(link).toHaveText(second);
		await expect(link).toHaveAttribute('href', /^\/movie\/\d+$/);
		await expect(rotate).not.toBeChecked();

		await page.getByRole('button', { name: 'Independent' }).click();
		await expect(link).not.toHaveText(second);
		await expect(link).toHaveText(await nameOf(0));
		expect(violations).toEqual([]);
	});
});

test('the heading, the project summary and an open search field show', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Sources' }).getByRole('listitem')).toHaveCount(4);
	await expect(page.getByRole('region', { name: 'Verdicts' })).toContainText('Watch with caution');
	const search = page.getByPlaceholder('Search films and series');
	await expect(search).toBeVisible();
	await search.focus();
	await expect(search).toBeFocused();
});

test('on a phone the search opens from its icon', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const search = page.getByPlaceholder('Search films and series');
	await expect(search).toBeHidden();
	await page.getByRole('button', { name: 'Search' }).click();
	await expect(search).toBeFocused();
});

test('theme toggle switches between light and dark and persists across reload', async ({
	page
}) => {
	await page.goto('/');

	const html = page.locator('html');
	const toggle = page.getByRole('button', { name: /Theme/i });

	// A first visit follows the system theme: nothing is pinned until the reader chooses. The
	// toggle reports the theme it resolved once it mounts.
	await expect(toggle).toHaveAttribute('data-mode', /^(light|dark)$/);
	await expect(html).not.toHaveAttribute('data-theme');
	const initial = await toggle.getAttribute('data-mode');

	// One click pins the other theme.
	const afterClick = initial === 'light' ? 'dark' : 'light';
	await toggle.click();
	await expect(html).toHaveAttribute('data-theme', afterClick);

	// After a reload the pre-paint script restores the pinned theme.
	await page.reload();
	await expect(html).toHaveAttribute('data-theme', afterClick);
});
