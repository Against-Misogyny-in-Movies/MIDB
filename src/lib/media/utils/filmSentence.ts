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

/** What Unconsenting Media records on sexual violence, in the tone of the film's verdict. */
function safetyClause({ umConcerns, safety }: LandingFilm): SentenceClause {
	const tone = safetyTierTone(safety.tier);
	if (umConcerns === null) return { text: 'has no Unconsenting Media entry', tone };
	if (umConcerns === 0) return { text: 'has no Unconsenting Media concerns', tone };
	return { text: `has ${umConcerns} sexual violence concern${umConcerns === 1 ? '' : 's'}`, tone };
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
