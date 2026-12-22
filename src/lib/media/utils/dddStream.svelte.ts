import type { DddResult } from '#lib/media/types/ddd.ts';
import { emptyDddResult } from './dddResult';
import { createStreamedState } from './streamedState.svelte.js';

/** The DDD result from the sources request: null while it loads, an empty result when the lookup rejects. */
export function createDddState(getPromise: () => Promise<DddResult>, isSeries: boolean = false) {
	return createStreamedState<DddResult, null>(getPromise, emptyDddResult(isSeries), null);
}
