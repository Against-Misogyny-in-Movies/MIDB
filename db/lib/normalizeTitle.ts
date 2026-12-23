const LEADING_ARTICLES = /^(the|a|an)\s+/;
/** Sequel numerals as digits. `i`, `v` and `x` are left alone: they are also words and names. */
const NUMERALS: Record<string, string> = {
	ii: '2',
	iii: '3',
	iv: '4',
	vi: '6',
	vii: '7',
	viii: '8',
	ix: '9'
};
const NUMERAL = new RegExp(`\\b(${Object.keys(NUMERALS).join('|')})\\b`, 'g');
const TRAILING_YEAR = /\s+((?:19|20)\d{2})$/;

/**
 * The key a title is matched on across sources. Every source's own title goes through it, so two
 * spellings of one title meet: case, accents and punctuation are dropped, a leading English
 * article too, a hyphen or dash is a space, "&" is "and", and "II" is "2".
 */
export function normalizeTitle(title: string): string {
	return title
		.trim()
		.toLowerCase()
		.replace(LEADING_ARTICLES, '')
		.replace(/&amp;|&/g, ' and ')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '') // strip diacritics
		.replace(/\p{Dash}/gu, ' ')
		.replace(/[^a-z0-9\s]/g, '') // strip punctuation
		.replace(NUMERAL, (numeral) => NUMERALS[numeral])
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Strips a trailing year from an already-normalized title key.
 * e.g. "wuthering heights 2026" → { key: "wuthering heights", year: 2026 }
 * If no trailing year, year is null.
 */
export function stripTrailingYear(normalized: string): { key: string; year: number | null } {
	const match = normalized.match(TRAILING_YEAR);
	if (match) {
		return { key: normalized.slice(0, -match[0].length), year: parseInt(match[1], 10) };
	}
	return { key: normalized, year: null };
}
