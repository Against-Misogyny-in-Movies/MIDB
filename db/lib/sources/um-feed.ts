import { z } from 'zod';
import { umFlagColumns } from '../../schema/columns.ts';
import type { umSource } from '../../schema/sources.ts';
import { normalizeTitle, stripTrailingYear } from '../normalizeTitle.ts';

/** The public feed of the Unconsenting Media catalogue, fetched once a day. */
export const UM_FEED_URL = 'https://www.unconsentingmedia.org/list.json';

export type UmKind = 'movie' | 'tv';

/** The nine flag keys of `um_source`, as `umFlagColumns()` declares them. */
export type UmFlagKey = keyof ReturnType<typeof umFlagColumns>;
export const UM_FLAG_KEYS = Object.keys(umFlagColumns()) as UmFlagKey[];

/** One UM item as `um_source` stores it, plus the kind the binding step needs. */
export type UmSourceRow = Required<typeof umSource.$inferInsert> & {
	kind: UmKind;
	sourceUpdatedAt: Date;
};

// The feed's `itemType` values for the kinds MIDB covers; books, games and podcasts are skipped.
const ITEM_TYPES: Record<string, UmKind> = { movie: 'movie', 'tv show': 'tv' };

const text = z.string().nullish();

const flagShape = Object.fromEntries(UM_FLAG_KEYS.map((key) => [key, z.boolean()])) as Record<
	UmFlagKey,
	z.ZodBoolean
>;

const itemSchema = z.object({
	...flagShape,
	id: z.number().int(),
	name: text,
	cleanName: text,
	cleanNameArticles: text,
	yearOfRelease: z.number().nullish(),
	comment: text,
	updatedAt: z.string().transform((value, ctx) => {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) {
			ctx.addIssue({ code: 'custom', message: `not a date: ${value}` });
			return z.NEVER;
		}
		return date;
	})
});

/** UM writes 0 for "year unknown", and has typing slips (206, 2918): neither is a year to match on. */
const isFilmYear = (year: number) => year >= 1870 && year < 2100;

const kindSchema = z.object({ itemType: z.string() });

/**
 * Reads the feed's JSON array into `um_source` rows for films and series. It validates the
 * rows it keeps and throws on a shape change, so a changed feed stops the sync instead of
 * writing wrong data. An empty result is the caller's to reject.
 */
export function parseUmFeed(json: unknown): UmSourceRow[] {
	if (!Array.isArray(json)) throw new Error('The Unconsenting Media feed is not an array.');
	const rows: UmSourceRow[] = [];
	for (const raw of json as unknown[]) {
		const type = kindSchema.safeParse(raw);
		if (!type.success)
			throw new Error('The Unconsenting Media feed has an item without an itemType.');
		const kind = ITEM_TYPES[type.data.itemType.toLowerCase()];
		if (!kind) continue;

		const parsed = itemSchema.safeParse(raw);
		if (!parsed.success) {
			const id = (raw as { id?: unknown }).id;
			throw new Error(
				`The Unconsenting Media feed changed shape (item ${String(id)}): ${z.prettifyError(parsed.error)}`
			);
		}
		const item = parsed.data;

		// The key comes from UM's title, by the rule that keys the films. UM's `cleanNameArticles` is
		// not it: it respells titles ("iron man ii", "deadpool andamp; wolverine", "skits a wonderful
		// life"). A year at the end ("Emma (2020)") is stripped from the key and kept as the year.
		const name = item.name?.trim() ?? '';
		const cleanName = item.cleanName?.trim() ?? '';
		const cleanNameArticles = item.cleanNameArticles?.trim() ?? '';
		const { key, year: embeddedYear } = stripTrailingYear(
			normalizeTitle(name) || cleanNameArticles || cleanName
		);
		const feedYear = item.yearOfRelease ?? null;
		rows.push({
			umId: item.id,
			kind,
			cleanName: cleanNameArticles || cleanName || name,
			cleanTitleKey: key,
			year: embeddedYear ?? (feedYear !== null && isFilmYear(feedYear) ? feedYear : null),
			...(Object.fromEntries(UM_FLAG_KEYS.map((key) => [key, item[key]])) as Record<
				UmFlagKey,
				boolean
			>),
			comment: item.comment?.trim() || null,
			sourceUpdatedAt: item.updatedAt
		});
	}
	return rows;
}
