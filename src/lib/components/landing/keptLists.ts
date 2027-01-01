import { browser } from '$app/env';
import type { LandingLists } from '#lib/media/types/landing.ts';

/** The films this tab shows. Memory only, so a full page load starts with new ones. */
let kept: LandingLists | null = null;

/**
 * The lists to show: the first ones with films that this tab received. Each server load draws
 * others at random, so without this a reader who opens a film and comes back would find the films
 * replaced. The server keeps nothing, because its memory is shared by every reader.
 */
export function keepLists(loaded: LandingLists): LandingLists {
	if (!browser) return loaded;
	if (!kept && (loaded.popular.length > 0 || loaded.independent.length > 0)) kept = loaded;
	return kept ?? loaded;
}
