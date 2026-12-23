import type { DddResult } from '#lib/media/types/ddd.ts';

/** `byEpisode`: a series with warnings on episodes only. `missing`: no entry, or no answer. */
export type DddState = 'loading' | 'warnings' | 'byEpisode' | 'none' | 'missing';

export interface DddStatus {
	state: DddState;
	/** The finding, as the Does the Dog Die row's title. */
	label: string;
}

/**
 * What Does the Dog Die says about a title. `visibleCount` is the warnings the current selection
 * shows. A series with warnings only on episodes, and no season picked, has them "by episode"; a
 * picked season or episode with none has none.
 */
export function dddStatus(
	ddd: DddResult | null,
	visibleCount: number,
	seasonPicked = false
): DddStatus {
	if (ddd === null) return { state: 'loading', label: 'Loading content warnings' };
	if (visibleCount > 0) {
		const label = `${visibleCount} content warning${visibleCount === 1 ? '' : 's'}`;
		return { state: 'warnings', label };
	}
	if (ddd.tags.length > 0 && !seasonPicked)
		return { state: 'byEpisode', label: 'Content warnings by episode' };
	if (ddd.itemId === null) return { state: 'missing', label: 'No content warning data' };
	return { state: 'none', label: 'No content warnings' };
}
