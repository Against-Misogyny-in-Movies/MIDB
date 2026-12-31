import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';
import type { UmEntry } from '#lib/media/types/um.ts';

vi.mock('$app/env', () => ({ browser: true }));
vi.mock('$app/env/public', () => ({ PUBLIC_TMDB_IMAGE_URL: '/img/tmdb' }));

const { default: MoviePage } = await import('../../../../routes/movie/[movieId]/+page.svelte');
const { default: SeriesPage } = await import('../../../../routes/tv/[seriesId]/+page.svelte');

const ZERO = { female: 0, male: 0, nonBinary: 0, unknown: 0, total: 0 };

const media = (tmdbId: string) => ({
	id: tmdbId,
	tmdbId,
	title: `Title ${tmdbId}`,
	imdbId: null,
	posterPath: null,
	backdropPath: null as string | null,
	overview: 'The plot.',
	releaseDate: '2011-12-14',
	genres: [{ id: 1, name: 'Crime' }],
	originCountry: ['US'],
	originalLanguage: 'en',
	spokenLanguages: [],
	cast: { ...ZERO, female: 2, male: 2, total: 4 },
	crew: { ...ZERO, male: 3, total: 3 },
	castMembers: [],
	crewDepartments: [],
	runtime: 158,
	budget: 0,
	revenue: 0,
	firstAirDate: '2008-01-20',
	lastAirDate: '',
	numberOfSeasons: 2,
	numberOfEpisodes: 4,
	episodeRunTime: [],
	networks: [],
	createdBy: [],
	seasons: [{ seasonNumber: 1, episodeCount: 2, name: 'Season 1' }]
});

const um = (umId: number, flags: Partial<UmEntry> = {}): UmEntry => ({
	umId,
	cleanName: `entry ${umId}`,
	year: 2011,
	comment: null,
	noRape: false,
	rapeMenDisImp: false,
	sexHarOnScrn: false,
	sexAdultTeen: false,
	childSexAbuse: false,
	incest: false,
	attemptedRape: false,
	rapeOffScrn: false,
	rapeOnScreen: false,
	...flags
});

const FIVE = {
	rapeOnScreen: true,
	rapeOffScrn: true,
	attemptedRape: true,
	incest: true,
	childSexAbuse: true
};

const tag = (id: number, doesName: string, season: number | null): TriggerTag => ({
	topicItemId: id,
	topicId: id,
	doesName,
	yesSum: 9,
	noSum: 1,
	comment: null,
	category: null,
	season,
	episode: season
});

const props = (tmdbId: string, umEntry: UmEntry | null, umCandidates: UmEntry[] = []) => ({
	data: {
		media: media(tmdbId),
		bechdel: { rating: 3, bechdelId: 1 },
		umEntry,
		umCandidates,
		syncedAt: {},
		letterboxdEnabled: false
	} as never
});

let ddd: DddResult;

beforeEach(() => {
	ddd = { itemId: 1, tags: [], isSeries: false };
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string) =>
			url.endsWith('/sources')
				? Response.json({ ddd, letterboxd: null })
				: Response.json({}, { status: 500 })
		)
	);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	window.location.hash = '';
});

const rating = (name: RegExp) => screen.findByRole('heading', { level: 2, name });
const row = (id: string) => document.querySelector<HTMLDetailsElement>(`details#${id}`)!;

describe('title page', () => {
	it('opens on the backdrop, and on the plain ground without one', async () => {
		const pictured = props('1', um(1)) as { data: { media: ReturnType<typeof media> } };
		pictured.data.media.backdropPath = '/still.jpg';
		const { container, rerender } = render(MoviePage, pictured as never);
		const picture = () => container.querySelector('.on-dark img');
		expect(picture()?.getAttribute('src')).toBe('/img/tmdb/w1280/still.jpg');
		await rerender(props('2', um(2)));
		expect(picture()).toBeNull();
		expect(screen.getByRole('heading', { level: 1, name: 'Title 2' })).toBeTruthy();
	});

	it('shows the rating once the late source answers, and announces it', async () => {
		render(MoviePage, props('1', um(1)));
		expect(await rating(/^Content safety: Checking$/)).toBeTruthy();
		const status = document.querySelector('.verdict-panel + [role="status"]')!;
		expect(status.textContent).toBe('');
		expect(await rating(/^Content safety: Safer to watch$/)).toBeTruthy();
		expect(status.textContent).toBe('Content safety: Safer to watch');
	});

	it('sets a title with a long word smaller on phones, so the word does not break', () => {
		const long = props('1', um(1)) as { data: { media: ReturnType<typeof media> } };
		long.data.media.title = 'Oppenheimer';
		render(MoviePage, long as never);
		const heading = screen.getByRole('heading', { level: 1, name: 'Oppenheimer' });
		expect(heading.classList.contains('long-word')).toBe(true);
	});

	it('opens the Unconsenting Media row from the concerns link, and closes it on the next title', async () => {
		const { rerender } = render(MoviePage, props('1', um(1, FIVE)));
		expect(row('unconsenting').open).toBe(false);
		await fireEvent.click(await screen.findByRole('link', { name: '2 more concerns' }));
		await waitFor(() => expect(row('unconsenting').open).toBe(true));
		window.location.hash = '';
		await rerender(props('2', um(2, FIVE)));
		expect(row('unconsenting').open).toBe(false);
	});

	it('rates a picked entry and keeps the focus on its row', async () => {
		render(MoviePage, props('1', null, [um(1), um(2, { rapeOnScreen: true })]));
		await fireEvent.click(screen.getByRole('button', { name: /entry 2/ }));
		expect(await rating(/^Content safety: Harmful content$/)).toBeTruthy();
		await waitFor(() =>
			expect(document.activeElement).toBe(row('unconsenting').querySelector('summary'))
		);
	});

	it('names the season a series rating covers, and the warning outside it', async () => {
		ddd = { itemId: 1, isSeries: true, tags: [tag(1, 'someone is raped', 2)] };
		render(SeriesPage, props('1', um(1)));
		expect(await screen.findByText('Sexual violence in an episode')).toBeTruthy();
		await fireEvent.change(screen.getByLabelText('Season'), { target: { value: '1' } });
		expect(await rating(/^Content safety, season 1: Safer to watch$/)).toBeTruthy();
		expect(screen.getByText('Sexual violence in another episode')).toBeTruthy();
	});
});
