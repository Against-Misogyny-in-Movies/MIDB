import { fetchSource, type FetchOptions } from './http.ts';

const TMDB_BASE = process.env.PUBLIC_TMDB_API_URL || 'https://api.themoviedb.org';
const TIMEOUT_MS = 30_000;

export type TmdbGetOptions = Pick<FetchOptions, 'fetchImpl' | 'retryDelayMs' | 'notFoundIsNull'>;

/**
 * The parsed JSON of one TMDB API path, or null for a 404 with `notFoundIsNull`. An auth
 * failure, a 5xx or a network error throws, so the step fails instead of reading as no data.
 */
export async function tmdbGet(
	path: string,
	token: string,
	options: TmdbGetOptions = {}
): Promise<unknown> {
	const res = await fetchSource(`${TMDB_BASE}/3/${path}`, {
		...options,
		timeoutMs: TIMEOUT_MS,
		headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
	});
	return res ? res.json() : null;
}
