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
		// An empty answer is cached for a minute, so the films may take that long to show.
		test.setTimeout(100_000);
		await expect(async () => {
			await page.goto('/');
			await expect(page.getByRole('button', { name: /^Landing Two/ })).toBeVisible({
				timeout: 2000
			});
		}).toPass({ timeout: 90_000, intervals: [5000] });

		const violations: string[] = [];
		page.on('console', (message) => {
			if (message.text().includes('Content Security Policy')) violations.push(message.text());
		});
		await page.reload();

		const finding = page.getByTestId('hero-headline');
		await page.getByRole('button', { name: /^Landing Two/ }).click();
		await expect(finding.getByRole('link', { name: 'Landing Two' })).toHaveAttribute(
			'href',
			'/movie/920002'
		);
		await expect(page.getByRole('switch', { name: 'Rotate films' })).not.toBeChecked();

		await page.getByRole('button', { name: 'Independent' }).click();
		await expect(finding.getByRole('link', { name: 'Landing Three' })).toBeVisible();
		await expect(page.getByRole('button', { name: /^Landing One/ })).toHaveCount(0);
		expect(violations).toEqual([]);
	});
});

test('the heading, the project summary and an open search field show', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByLabel('About MIDB')).toContainText('sexual violence flags');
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
