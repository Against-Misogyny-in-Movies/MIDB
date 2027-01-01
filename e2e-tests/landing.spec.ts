import { expect, test } from '@playwright/test';
import { removeLandingFilms, seedLandingFilm } from './support/db.ts';

test.describe('with films', () => {
	// More popular films than one draw shows, so a second draw would differ.
	const FILMS = [
		{ list: 'popular', position: -6, tmdbId: 920004, title: 'Landing Four' },
		{ list: 'popular', position: -5, tmdbId: 920005, title: 'Landing Five' },
		{ list: 'popular', position: -4, tmdbId: 920006, title: 'Landing Six' },
		{ list: 'popular', position: -3, tmdbId: 920007, title: 'Landing Seven' },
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

		// The list is in the address: changing it keeps the films, and a reload keeps the list.
		const lists = page.getByRole('group', { name: 'Film list' });
		const popular = await films.locator('.name').allInnerTexts();
		const independent = lists.getByRole('link', { name: 'Independent' });
		await page.evaluate(() => window.scrollTo(0, 200));
		await independent.click();
		await expect(page).toHaveURL('/?list=independent');
		await expect(independent).toBeFocused();
		expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
		await expect(link).not.toHaveText(second);
		await expect(link).toHaveText(await nameOf(0));
		await page.goBack();
		await expect(page).toHaveURL('/');
		await expect(films.locator('.name')).toHaveText(popular);

		// A visit to a film's page and back keeps the films, by the browser's Back or the logo.
		await link.click();
		await expect(page).toHaveURL(/\/movie\/\d+$/);
		await page.goBack();
		await expect(page).toHaveURL('/');
		await expect(films.locator('.name')).toHaveText(popular);
		await link.click();
		await expect(page).toHaveURL(/\/movie\/\d+$/);
		await page.getByRole('banner').getByRole('link', { name: 'MIDB' }).click();
		await expect(page).toHaveURL('/');
		await expect(films.locator('.name')).toHaveText(popular);

		await independent.click();
		await expect(page).toHaveURL('/?list=independent');
		await page.reload();
		await expect(independent).toHaveAttribute('aria-current', 'true');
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

// The hero and the header over it are dark in both themes. The build rewrites `light-dark()`, so
// only the built site shows whether their tokens follow.
test('the hero and its header read the same in the light and dark themes', async ({ page }) => {
	// A fresh load each time, so no colour is read in the middle of its transition.
	const coloursIn = async (colorScheme: 'light' | 'dark') => {
		await page.emulateMedia({ colorScheme });
		await page.goto('/');
		await expect(page.locator('header .sign-in')).toBeVisible();
		return page.evaluate(() => {
			const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
			return {
				page: style('body').backgroundColor,
				ground: style('.hero').backgroundColor,
				heading: style('.hero h1').color,
				link: style('header .nav-link').color,
				button: style('header .sign-in').backgroundColor
			};
		});
	};
	const { page: darkPage, ...dark } = await coloursIn('dark');
	expect(dark.ground).toBe(darkPage);
	expect(dark.heading).not.toBe(dark.ground);

	const { page: lightPage, ...light } = await coloursIn('light');
	expect(lightPage).not.toBe(darkPage);
	expect(light).toEqual(dark);

	// Light pinned by the reader while the system is dark.
	await page.evaluate(() => localStorage.setItem('theme', 'light'));
	expect(await coloursIn('dark')).toEqual({ page: lightPage, ...dark });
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
