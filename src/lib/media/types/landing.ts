import type { SafetyTier } from '#lib/media/utils/verdict.ts';

/** Size of the two seeded sources (see `#lib/server/data/catalogue.ts`). */
export interface CatalogueCounts {
	bechdelRatings: number;
	umEntries: number;
}

/** One film of the landing page's lists (see `#lib/server/data/landing-films.ts`). */
export interface LandingFilm {
	/** As stored, normally reading order ("The Matrix"); render with `displayTitle`, which also reorders "Matrix, The". */
	title: string;
	tmdbId: number;
	/** TMDB's `backdrop_path` (`/abc.jpg`). */
	backdropPath: string;
	/** Null without a Bechdel Test rating. */
	bechdelRating: number | null;
	/** Null without an Unconsenting Media entry. */
	umConcerns: number | null;
	/** Whether Does the Dog Die has a sexual violence warning, by the rule that raises the verdict. */
	dddSexualViolence: boolean;
	/** The content safety verdict of the film's own page. */
	safety: { tier: SafetyTier; label: string };
}

export interface LandingLists {
	popular: LandingFilm[];
	independent: LandingFilm[];
}

export type LandingList = keyof LandingLists;
