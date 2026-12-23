/**
 * How far apart a UM year and a title's year may be and still match when no year is equal.
 * UM often dates a film by its festival premiere and TMDB by its release (The Witch: UM 2015,
 * TMDB 2016), so the two can differ by one.
 */
export const UM_YEAR_TOLERANCE = 1;

/** Whether two known years are within `UM_YEAR_TOLERANCE` of each other. */
export function isNearYear(a: number, b: number): boolean {
	return Math.abs(a - b) <= UM_YEAR_TOLERANCE;
}

/** A film `titles` row, as far as matching needs it. */
export interface TitleCandidate {
	id: string;
	year: number | null;
}

/** `cleanTitle` → the films with that key. */
export type CleanTitleIndex = Map<string, TitleCandidate[]>;

/** How well a UM year fits a film's, best first; `far` is another film of the same name. */
const YEAR_FITS = ['exact', 'near', 'unknown', 'far'] as const;
export type YearFit = (typeof YEAR_FITS)[number];

function yearFit(a: number | null, b: number | null): YearFit {
	if (a === null || b === null) return 'unknown';
	if (a === b) return 'exact';
	return isNearYear(a, b) ? 'near' : 'far';
}

/** Whether `a` fits at least as well as `b`. */
export function fitsAsWell(a: YearFit, b: YearFit): boolean {
	return YEAR_FITS.indexOf(a) <= YEAR_FITS.indexOf(b);
}

/** `ambiguous`: films have the title key, but the years do not settle on one of them. */
export type UmMatch =
	| { kind: 'matched'; titleId: string; fit: YearFit }
	| { kind: 'ambiguous'; candidateYears: (number | null)[] }
	| { kind: 'no_match' };

export function buildCleanTitleIndex(
	films: readonly { id: string; cleanTitle: string; year: number | null }[]
): CleanTitleIndex {
	const index: CleanTitleIndex = new Map();
	for (const film of films) {
		const candidate = { id: film.id, year: film.year };
		const existing = index.get(film.cleanTitle);
		if (existing) existing.push(candidate);
		else index.set(film.cleanTitle, [candidate]);
	}
	return index;
}

/**
 * Binds a UM film to a `titles` film by title key and year. The only film with the key is a match
 * unless its year and UM's are both known and further apart than `isNearYear` allows: that is a
 * remake or another film of the name. Several films need the UM year to equal one of theirs, or
 * else to be near exactly one of theirs. The rule is the build-time twin of the runtime picker in
 * `src/lib/server/data/um-candidates.ts`.
 */
export function matchUmFilm(
	index: CleanTitleIndex,
	cleanTitleKey: string,
	year: number | null
): UmMatch {
	const films = (index.get(cleanTitleKey) ?? []).map(({ id, year: filmYear }) => ({
		id,
		year: filmYear,
		fit: yearFit(year, filmYear)
	}));
	if (films.length === 0) return { kind: 'no_match' };

	const near = films.filter((film) => film.fit === 'near');
	const match =
		films.length === 1
			? films.find((film) => film.fit !== 'far')
			: (films.find((film) => film.fit === 'exact') ?? (near.length === 1 ? near[0] : undefined));
	return match
		? { kind: 'matched', titleId: match.id, fit: match.fit }
		: { kind: 'ambiguous', candidateYears: films.map((film) => film.year) };
}
