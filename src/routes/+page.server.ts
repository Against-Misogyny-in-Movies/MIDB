import type { PageServerLoad } from './$types';
import { PUBLIC_NO_STORE, PUBLIC_PAGE } from '#lib/server/http/cache.ts';
import { getCatalogueCounts } from '#lib/server/data/catalogue.ts';
import { getLandingFilms } from '#lib/server/data/landing-films.ts';

export const load: PageServerLoad = async ({ setHeaders }) => {
	// The page still renders (search and sources) when the database is unreachable, without the
	// counts and the films. Only a complete page is kept by the edge.
	try {
		const [counts, { lists, complete }] = await Promise.all([
			getCatalogueCounts(),
			getLandingFilms()
		]);
		setHeaders({ ...(complete ? PUBLIC_PAGE : PUBLIC_NO_STORE) });
		return { counts, lists };
	} catch (error) {
		console.error('landing: catalogue query failed', error);
		setHeaders({ ...PUBLIC_NO_STORE });
		return { counts: null, lists: { popular: [], independent: [] } };
	}
};
