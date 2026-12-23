export const BECHDEL_TIERS = [
	{ level: 0, label: 'Two named women' },
	{ level: 1, label: 'Who talk to each other' },
	{ level: 2, label: 'About something other than a man' },
	{ level: 3, label: 'Passes the Bechdel Test' }
] as const;

/** The one flag that marks the absence of a concern (`noRape`). */
export const NO_RAPE_LABEL = 'No rape or sexual assault';

export const UM_FLAGS = [
	{ key: 'noRape', label: NO_RAPE_LABEL },
	{ key: 'rapeMenDisImp', label: 'Rape or sexual assault mentioned/discussed/implied' },
	{ key: 'sexHarOnScrn', label: 'Sexual harassment on screen' },
	{ key: 'sexAdultTeen', label: 'Sexual relationship between adult and teenager' },
	{ key: 'childSexAbuse', label: 'Child sexual abuse' },
	{ key: 'incest', label: 'Incest' },
	{ key: 'attemptedRape', label: 'Attempted rape' },
	{ key: 'rapeOffScrn', label: 'Rape off-screen or strongly implied' },
	{ key: 'rapeOnScreen', label: 'Rape on screen' }
] as const;

export type UmFlagKey = (typeof UM_FLAGS)[number]['key'];

export function dddUrl(itemId: number | null): string {
	return itemId ? `https://www.doesthedogdie.com/media/${itemId}` : 'https://www.doesthedogdie.com';
}

export function umFlagCount(umData: Record<UmFlagKey, boolean> | null): number {
	if (!umData) return 0;
	return UM_FLAGS.filter((f) => f.key !== 'noRape' && umData[f.key]).length;
}

/**
 * One Unconsenting Media catalogue entry: the full flag set plus comment. Both a seeded binding
 * and a user-picked candidate render through this shape. The concern count is `umFlagCount`.
 */
export type UmEntry = {
	umId: number;
	cleanName: string;
	year: number | null;
	comment: string | null;
} & Record<UmFlagKey, boolean>;
