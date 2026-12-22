import type { LandingFilm } from '#lib/media/types/landing.ts';
import { bechdelTone, safetyTierTone, type BadgeTone } from './tones';

/** One highlighted clause of the landing sentence. */
export interface SentenceClause {
	text: string;
	tone: BadgeTone;
}

/** "<film> <safety> and|but <bechdel>." for the landing page. */
export interface FilmSentence {
	safety: SentenceClause;
	/** "but" when one clause reads well and the other does not; "and" otherwise. */
	joiner: 'and' | 'but';
	bechdel: SentenceClause;
}

/**
 * What the sources found on sexual violence. A film Unconsenting Media raises nothing on, or has
 * no entry for, still reads as warned about when Does the Dog Die warns of it, so the sentence
 * never contradicts the verdict.
 */
function safetyClause({ umConcerns, dddSexualViolence, safety }: LandingFilm): SentenceClause {
	if (umConcerns) {
		return {
			text: `has ${umConcerns} sexual violence concern${umConcerns === 1 ? '' : 's'}`,
			tone: safetyTierTone(safety.tier)
		};
	}
	if (dddSexualViolence) return { text: 'has a sexual violence warning', tone: 'neg' };
	if (umConcerns === null) return { text: 'has no Unconsenting Media entry', tone: 'neutral' };
	// Only one source looked: the sentence names it.
	if (dddSexualViolence === null) {
		return { text: 'has no Unconsenting Media concerns', tone: safetyTierTone(safety.tier) };
	}
	return { text: 'has no sexual violence concerns', tone: 'pos' };
}

function bechdelClause(rating: number | null): SentenceClause {
	if (rating === null) return { text: 'no Bechdel Test rating', tone: 'neutral' };
	return {
		text: rating === 3 ? 'passes the Bechdel Test' : `scores ${rating}/3 on the Bechdel Test`,
		tone: bechdelTone(rating)
	};
}

/** The two clauses for a film, toned like their badges elsewhere on the site. */
export function filmSentence(film: LandingFilm): FilmSentence {
	const safety = safetyClause(film);
	const bechdel = bechdelClause(film.bechdelRating);

	const good = (t: BadgeTone) => t === 'pos';
	const bad = (t: BadgeTone) => t === 'mid' || t === 'neg';
	const contrast =
		(good(safety.tone) && bad(bechdel.tone)) || (bad(safety.tone) && good(bechdel.tone));

	return { safety, joiner: contrast ? 'but' : 'and', bechdel };
}
