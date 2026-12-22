import { isMain } from '../../../scripts/lib/is-main.ts';
import { backfillTmdb } from '../backfillTmdb.ts';
import { runSync } from './lib/run.ts';
import { readTmdbFilm } from './lib/tmdb-film.ts';
import { syncBechdel } from './sync-bechdel.ts';
import { syncLanding } from './sync-landing.ts';
import { syncPopularity } from './sync-popularity.ts';
import { syncUm } from './sync-um.ts';

/**
 * Every source in the order the data depends on: Unconsenting Media, the Bechdel Test, TMDB ids
 * for the new films, popularity, then the landing page's film lists. The TMDB steps need `TMDB_API_TOKEN` and are skipped with
 * a notice without it, so a contributor needs no account. `--fixtures` reads the test fixtures
 * and never calls TMDB's API.
 */
if (isMain(import.meta.url)) {
	await runSync(process.argv.slice(2), async (db, sources, args) => {
		const feed = await sources.umFeed();
		await syncUm(db, feed);
		const bechdel = await syncBechdel(db, sources, { full: args.full });
		// UM binds to film titles, so films the Bechdel sync just added are bound by a second pass
		// over the same feed (it writes only the new bindings).
		if (bechdel.titlesInserted > 0) await syncUm(db, feed);

		const token = process.env.TMDB_API_TOKEN;
		if (!token) {
			console.log(
				'TMDB_API_TOKEN is not set: skipping the TMDB id backfill, the popularity sync and the landing lists.'
			);
			return;
		}
		if (args.fixtures) {
			console.log(
				'--fixtures reads no TMDB API: skipping the TMDB id backfill and the landing lists.'
			);
		} else await backfillTmdb(db, token);
		await syncPopularity(db, sources);
		if (!args.fixtures) await syncLanding(db, (tmdbId) => readTmdbFilm(tmdbId, token));
	});
}
