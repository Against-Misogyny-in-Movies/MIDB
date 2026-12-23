import type { SafetyTier } from '#lib/media/utils/verdict.ts';

/** Size of the two seeded sources (see `#lib/server/data/catalogue.ts`). */
export interface CatalogueCounts {
	bechdelRatings: number;
	umEntries: number;
}

/** One film of the landing page's lists (see `#lib/server/data/landing-films.ts`). */
export interface LandingFilm {
	/** TMDB's title, as on the film's page. */
	title: string;
	tmdbId: number;
	/** TMDB's `backdrop_path` (`/abc.jpg`). */
	backdropPath: string;
	/** Null without a Bechdel Test rating. */
	bechdelRating: number | null;
	/** Null without an Unconsenting Media entry. */
	umConcerns: number | null;
	/** The content safety verdict on Unconsenting Media alone; `unknown` without an entry. */
	safety: { tier: SafetyTier; label: string };
}

export interface LandingLists {
	popular: LandingFilm[];
	independent: LandingFilm[];
}

export type LandingList = keyof LandingLists;
