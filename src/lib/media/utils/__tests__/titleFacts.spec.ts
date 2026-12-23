import { describe, expect, test } from 'vitest';
import type { Movie } from '#lib/media/types/movie.ts';
import type { Series } from '#lib/media/types/series.ts';
import { letterboxdFact, movieFacts, seriesFacts } from '#lib/media/utils/titleFacts.ts';

const film = {
	releaseDate: '2011-12-14',
	originCountry: ['US', 'SE'],
	originalLanguage: 'en',
	budget: 90000000,
	revenue: 0
} as unknown as Movie;

const series = {
	firstAirDate: '2008-01-20',
	lastAirDate: '',
	numberOfSeasons: 5,
	numberOfEpisodes: 0,
	episodeRunTime: [],
	networks: [{ name: 'AMC' }],
	createdBy: [],
	originCountry: [],
	originalLanguage: ''
} as unknown as Series;

describe('title facts', () => {
	test('a film lists the facts it has and drops the rest', () => {
		const facts = movieFacts(film);
		expect(facts.map((f) => f.label)).toEqual(['Released', 'Country', 'Language', 'Budget']);
		expect(facts[0].value).toBe('14/12/2011');
	});

	test('a series lists the facts it has and drops the rest', () => {
		expect(seriesFacts(series)).toEqual([
			{ label: 'First aired', value: '20/01/2008' },
			{ label: 'Seasons', value: '5' },
			{ label: 'Networks', value: 'AMC' }
		]);
	});
});

describe('letterboxdFact', () => {
	const url = 'https://letterboxd.com/film/x/';

	test('has a value in every state, so the slot never appears late', () => {
		expect(letterboxdFact(undefined)).toMatchObject({ value: 'Loading…', busy: true });
		expect(letterboxdFact('failed').value).toBe('Not available');
		expect(letterboxdFact(null).value).toBe('No data');
	});

	test('links the rating and reads it out with its count', () => {
		expect(letterboxdFact({ rating: 3.84, ratingCount: 1200, url })).toEqual({
			label: 'Letterboxd',
			value: '3.8/5',
			href: url,
			ariaLabel: 'Letterboxd: 3.8 out of 5 from 1,200 ratings, opens Letterboxd in a new tab'
		});
		expect(letterboxdFact({ rating: 4, ratingCount: null, url }).ariaLabel).toBe(
			'Letterboxd: 4.0 out of 5, opens Letterboxd in a new tab'
		);
	});
});
