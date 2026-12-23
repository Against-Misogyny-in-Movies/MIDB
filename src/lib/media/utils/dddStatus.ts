import type { DddResult } from '#lib/media/types/ddd.ts';

/**
 * `byEpisode`: a series with warnings on episodes only. `noneSelected`: the title has warnings, the
 * picked season or episode none. `missing`: no entry, or no answer.
 */
export type DddState = 'loading' | 'warnings' | 'byEpisode' | 'none' | 'noneSelected' | 'missing';

export interface DddStatus {
	state: DddState;
	/** The finding, as the Does the Dog Die row's title. */
	label: string;
}

/**
 * What Does the Dog Die says about a title. `visibleCount` is the warnings the current selection
 * shows.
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
	if (ddd.tags.length > 0) {
		return seasonPicked
			? { state: 'noneSelected', label: 'No content warnings for this selection' }
			: { state: 'byEpisode', label: 'Content warnings by episode' };
	}
	if (ddd.itemId === null) return { state: 'missing', label: 'No content warning data' };
	return { state: 'none', label: 'No content warnings' };
}
