import type { DddResult } from '#lib/media/types/ddd.ts';

/** The Does the Dog Die result of a title it has no page for, or did not answer about. */
export const emptyDddResult = (isSeries = false): DddResult => ({
	itemId: null,
	tags: [],
	isSeries
});
