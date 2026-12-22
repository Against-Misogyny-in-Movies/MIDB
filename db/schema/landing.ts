import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { titles } from './titles.ts';
import { enumCheck } from './columns.ts';

export const landingList = ['popular', 'independent'] as const;

/**
 * The films of the landing page's two lists, replaced as a whole by the daily sync
 * (`db/scripts/sync/sync-landing.ts`). A row holds only what the lists add: the film itself and
 * its ratings are read through `title_id`. `backdrop_path` is TMDB's (`/abc.jpg`).
 */
export const landingFilms = sqliteTable(
	'landing_films',
	{
		list: text('list', { enum: landingList }).notNull(),
		position: integer('position').notNull(),
		titleId: text('title_id')
			.notNull()
			.references(() => titles.id, { onDelete: 'cascade' }),
		backdropPath: text('backdrop_path').notNull()
	},
	(t) => [
		primaryKey({ columns: [t.list, t.position] }),
		enumCheck('landing_films_list_check', t.list, landingList)
	]
);
