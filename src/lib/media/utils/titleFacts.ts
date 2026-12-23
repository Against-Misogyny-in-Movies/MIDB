import type { LetterboxdOutcome } from '#lib/media/types/letterboxd.ts';
import type { Movie } from '#lib/media/types/movie.ts';
import type { Series } from '#lib/media/types/series.ts';
import { countryName, formatCurrency, formatDate, formatRuntime, languageName } from './format';

/** One field of a title page's About section. */
export interface Fact {
	label: string;
	value: string;
	/** Another site's page for the value; opens in a new tab. */
	href?: string;
	/** The link's accessible name, when the visible text is not the whole reading. */
	ariaLabel?: string;
	/** The value is still loading. */
	busy?: boolean;
}

/** The facts with a value: a field TMDB leaves empty (`—` or nothing) is not listed. */
const known = (facts: Fact[]) => facts.filter((f) => f.value !== '' && f.value !== '—');

const countries = (codes: string[]) => codes.map((c) => countryName(c)).join(', ');
const names = (items: { name: string }[]) => items.map((i) => i.name).join(', ');
const language = (code: string) => (code ? languageName(code) : '');
const count = (n: number) => (n ? String(n) : '');

/** A film's facts. The runtime is in the header. */
export function movieFacts(movie: Movie): Fact[] {
	return known([
		{ label: 'Released', value: formatDate(movie.releaseDate) },
		{ label: 'Country', value: countries(movie.originCountry) },
		{ label: 'Language', value: language(movie.originalLanguage) },
		{ label: 'Budget', value: formatCurrency(movie.budget) },
		{ label: 'Revenue', value: formatCurrency(movie.revenue) }
	]);
}

export function seriesFacts(series: Series): Fact[] {
	return known([
		{ label: 'First aired', value: formatDate(series.firstAirDate) },
		{ label: 'Last aired', value: formatDate(series.lastAirDate) },
		{ label: 'Seasons', value: count(series.numberOfSeasons) },
		{ label: 'Episodes', value: count(series.numberOfEpisodes) },
		{ label: 'Episode runtime', value: formatRuntime(series.episodeRunTime[0] ?? 0) },
		{ label: 'Networks', value: names(series.networks) },
		{ label: 'Created by', value: names(series.createdBy) },
		{ label: 'Country', value: countries(series.originCountry) },
		{ label: 'Language', value: language(series.originalLanguage) }
	]);
}

const countFormat = new Intl.NumberFormat('en-US');

/**
 * The film's Letterboxd rating. It is listed in every state, `undefined` (loading) included, so
 * the rating replaces "Loading…" in place.
 */
export function letterboxdFact(result: LetterboxdOutcome | undefined): Fact {
	const label = 'Letterboxd';
	if (result === undefined) return { label, value: 'Loading…', busy: true };
	if (result === 'failed') return { label, value: 'Not available' };
	if (result === null) return { label, value: 'No data' };
	const rating = result.rating.toFixed(1);
	const n = result.ratingCount;
	const from = n === null ? '' : ` from ${countFormat.format(n)} rating${n === 1 ? '' : 's'}`;
	return {
		label,
		value: `${rating}/5`,
		href: result.url,
		ariaLabel: `Letterboxd: ${rating} out of 5${from}, opens Letterboxd in a new tab`
	};
}
