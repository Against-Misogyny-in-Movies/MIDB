import type { PageServerLoad } from './$types';
import { PUBLIC_NO_STORE } from '#lib/server/http/cache.ts';
import { getCatalogueCounts } from '#lib/server/data/catalogue.ts';
import { getLandingFilms } from '#lib/server/data/landing-films.ts';

export const load: PageServerLoad = async ({ setHeaders }) => {
	// Each load draws its own films, so no cache may keep the page; the tab keeps the first ones it
	// gets (`#lib/components/landing/keptLists.ts`). The open list is read from the
	// URL by the page, not here: changing it then keeps the films and asks the server for nothing.
	setHeaders({ ...PUBLIC_NO_STORE });
	// The page still renders (search and sources) when the database is unreachable, without the
	// counts and the films.
	try {
		const [counts, lists] = await Promise.all([getCatalogueCounts(), getLandingFilms()]);
		return { counts, lists };
	} catch (error) {
		console.error('landing: catalogue query failed', error);
		return { counts: null, lists: { popular: [], independent: [] } };
	}
};
