import { tmdbGet, type TmdbGetOptions } from './tmdb-api.ts';

/**
 * TMDB's id for a film, or null when TMDB has no film with that IMDb id. Only an OK answer
 * without a film counts as not found: an auth failure, a 5xx or a network error throws, so
 * the step fails instead of reporting every film as unknown.
 */
export async function resolveTmdbId(
	imdbId: string,
	token: string,
	options: Pick<TmdbGetOptions, 'fetchImpl' | 'retryDelayMs'> = {}
): Promise<number | null> {
	const data = (await tmdbGet(`find/${imdbId}?external_source=imdb_id`, token, options)) as {
		movie_results?: unknown;
	} | null;
	if (!Array.isArray(data?.movie_results)) {
		throw new Error(`TMDB's /find answer for ${imdbId} has no movie_results.`);
	}
	const first = data.movie_results[0] as { id?: unknown } | undefined;
	return typeof first?.id === 'number' ? first.id : null;
}
