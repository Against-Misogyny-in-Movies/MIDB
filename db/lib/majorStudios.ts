/**
 * The studios whose films are left out of the landing page's Independent list, as the start of
 * the company name TMDB gives, in the form `normalizeCompany` returns. A film counts as a major
 * studio's when any of its production companies is one of these, a subsidiary or a specialty
 * label included.
 */
const MAJOR_STUDIOS = [
	// Disney
	'walt disney',
	'disney',
	'disneytoon',
	'pixar',
	'marvel studios',
	'marvel entertainment',
	'lucasfilm',
	'20th century fox',
	'20th century studios',
	'twentieth century fox',
	'searchlight pictures',
	'fox searchlight',
	'fox 2000',
	'fox atomic',
	'blue sky studios',
	'touchstone pictures',
	'hollywood pictures',
	// Warner Bros. Discovery
	'warner bros',
	'warner animation',
	'warner independent pictures',
	'new line cinema',
	'new line productions',
	'castle rock entertainment',
	'dc studios',
	'dc films',
	'dc entertainment',
	'hbo',
	// Universal
	'universal pictures',
	'universal studios',
	'universal international',
	'universal animation studios',
	'universal 1440 entertainment',
	'focus features',
	'illumination entertainment',
	'working title films',
	'dreamworks',
	'amblin',
	// Paramount
	'paramount',
	'nickelodeon',
	'skydance',
	'miramax',
	'dimension films',
	// Sony
	'columbia pictures',
	'columbia tristar',
	'sony pictures',
	'tristar',
	'screen gems',
	// Amazon MGM
	'metro goldwyn mayer',
	'mgm',
	'amazon mgm',
	'amazon studios',
	'united artists',
	'orion pictures',
	// Other large United States companies
	'netflix',
	'apple studios',
	'apple original films',
	'lionsgate',
	'lions gate',
	'summit entertainment',
	'legendary pictures',
	'legendary entertainment',
	'legendary east',
	'rko radio pictures',
	// Japan
	'toho',
	'toei',
	'shochiku',
	'kadokawa',
	'nikkatsu',
	// South Korea
	'cj entertainment',
	'cj enm',
	'lotte entertainment',
	'lotte cultureworks',
	'showbox',
	// China
	'china film',
	'huayi brothers',
	'bona film',
	'wanda pictures',
	'wanda media',
	'tencent pictures',
	'alibaba pictures',
	'beijing enlight',
	// India
	'yash raj films',
	't series',
	'dharma productions',
	'eros international',
	'reliance entertainment',
	// Europe
	'gaumont',
	'pathe',
	'studiocanal',
	'constantin film'
];

/** Studios whose whole name is one common word: other companies' names start with it. */
const MAJOR_STUDIO_NAMES = new Set(['illumination', 'universal']);

/** Lower case, accents dropped, every run of other characters one space, no leading "the": "The Walt Disney Company" → "walt disney company". */
function normalizeCompany(name: string): string {
	return name
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim()
		.replace(/^the /, '');
}

/** Whether any of a film's production companies is a major studio (`MAJOR_STUDIOS`, `MAJOR_STUDIO_NAMES`). */
export function hasMajorStudio(companies: readonly string[]): boolean {
	return companies.some((company) => {
		const name = normalizeCompany(company);
		if (MAJOR_STUDIO_NAMES.has(name)) return true;
		return MAJOR_STUDIOS.some((studio) => name === studio || name.startsWith(`${studio} `));
	});
}
