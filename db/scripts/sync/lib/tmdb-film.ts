import { z } from 'zod';
import { tmdbGet, type TmdbGetOptions } from './tmdb-api.ts';

/** What the landing lists need of a film's TMDB details. */
export interface TmdbFilm {
	/** TMDB's `backdrop_path` (`/abc.jpg`), or null when the film has no backdrop. */
	backdropPath: string | null;
	/** Names of the production companies TMDB lists. */
	companies: string[];
	adult: boolean;
}

const filmSchema = z.object({
	// The shape the image route serves (`TMDB_IMAGE_FILE`), so a stored path always loads.
	backdrop_path: z
		.string()
		.regex(/^\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/)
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
		backdropPath: parsed.data.backdrop_path,
		companies: parsed.data.production_companies.map((c) => c.name),
		adult: parsed.data.adult
	};
}
