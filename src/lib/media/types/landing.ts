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
	/**
	 * Whether Does the Dog Die has a sexual violence warning, by the rule that raises the verdict.
	 * Null when it did not answer or has no page for the film.
	 */
	dddSexualViolence: boolean | null;
	/** The content safety verdict of the film's own page; `unknown` while it could still get worse. */
	safety: { tier: SafetyTier; label: string };
}

export interface LandingLists {
	popular: LandingFilm[];
	independent: LandingFilm[];
}

export type LandingList = keyof LandingLists;
