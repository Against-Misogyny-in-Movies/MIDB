import type { UmEntry } from '#lib/media/types/um.ts';

/**
 * The Unconsenting Media entry a title shows before any reader's pick: the bound one, else a lone
 * candidate. Null when there is none, or several to choose from.
 */
export function settledUmEntry(
	bound: UmEntry | null,
	candidates: readonly UmEntry[]
): UmEntry | null {
	return bound ?? (candidates.length === 1 ? candidates[0] : null);
}
