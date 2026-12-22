import { z } from 'zod';
import { TMDB_IMAGE_FILE } from '../../../lib/tmdbImageFile.ts';
import { tmdbGet, type TmdbGetOptions } from './tmdb-api.ts';

/** What the landing lists need of a film's TMDB details. */
export interface TmdbFilm {
	title: string;
	/** `YYYY-MM-DD`, or null when TMDB has none. */
	releaseDate: string | null;
	/** TMDB's `backdrop_path` (`/abc.jpg`), or null when the film has no backdrop. */
	backdropPath: string | null;
	/** Names of the production companies TMDB lists. */
	companies: string[];
	adult: boolean;
}

const filmSchema = z.object({
	title: z.string().min(1),
	release_date: z.string().nullish(),
	// Only a file the image route serves, so a stored path always loads.
	backdrop_path: z
		.string()
		.refine((path) => path.startsWith('/') && TMDB_IMAGE_FILE.test(path.slice(1)))
		.nullable()
		.catch(null),
	production_companies: z.array(z.object({ name: z.string() })),
	adult: z.boolean()
});

/** A film's TMDB details, or null when TMDB no longer has the id. An answer of another shape throws. */
export async function readTmdbFilm(
	tmdbId: number,
	token: string,
	options: Pick<TmdbGetOptions, 'fetchImpl' | 'retryDelayMs'> = {}
): Promise<TmdbFilm | null> {
	const data = await tmdbGet(`movie/${tmdbId}`, token, { ...options, notFoundIsNull: true });
	if (data === null) return null;
	const parsed = filmSchema.safeParse(data);
	if (!parsed.success) {
		throw new Error(`TMDB's answer for film ${tmdbId} is not a film.`, { cause: parsed.error });
	}
	return {
		title: parsed.data.title,
		releaseDate: parsed.data.release_date || null,
		backdropPath: parsed.data.backdrop_path,
		companies: parsed.data.production_companies.map((c) => c.name),
		adult: parsed.data.adult
	};
}
