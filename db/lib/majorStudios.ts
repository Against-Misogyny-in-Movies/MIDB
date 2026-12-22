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
	'blue sky studios',
	'touchstone pictures',
	'hollywood pictures',
	// Warner Bros. Discovery
	'warner bros',
	'warner animation',
	'new line cinema',
	'castle rock entertainment',
	'dc studios',
	'dc films',
	'dc entertainment',
	'hbo',
	// Universal
	'universal',
	'focus features',
	'illumination',
	'working title films',
	'dreamworks',
	'amblin',
	// Paramount
	'paramount',
	'nickelodeon',
	'skydance',
	'miramax',
	// Sony
	'columbia pictures',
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
	'lotte',
	'showbox',
	// China
	'china film',
	'huayi brothers',
	'bona film',
	'wanda',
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

/** Lower case, accents dropped, every run of other characters one space: "Metro-Goldwyn-Mayer" → "metro goldwyn mayer". */
function normalizeCompany(name: string): string {
	return name
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();
}

/** Whether any of a film's production companies is a major studio (`MAJOR_STUDIOS`). */
export function hasMajorStudio(companies: readonly string[]): boolean {
	return companies.some((company) => {
		const name = normalizeCompany(company);
		return MAJOR_STUDIOS.some((studio) => name === studio || name.startsWith(`${studio} `));
	});
}
