<script lang="ts" module>
	import type { GenderBreakdown } from '#lib/media/types/media.ts';

	/** The gender series in the order they are drawn, with their names and colours. */
	export const GENDER_SEGMENTS = [
		{ key: 'female', label: 'Women', color: '--seg-female' },
		{ key: 'male', label: 'Men', color: '--seg-male' },
		{ key: 'nonBinary', label: 'Non-binary', color: '--seg-nonbinary' },
		{ key: 'unknown', label: 'Unknown', color: '--seg-unknown' }
	] as const;

	export function genderPct(count: number, total: number): number {
		if (total === 0) return 0;
		return Math.round((count / total) * 100);
	}
</script>

<script lang="ts">
	interface Props {
		/** "Cast" or "Crew": names the bar. */
		label: string;
		breakdown: GenderBreakdown;
		/** The bar of a row's preview. */
		slim?: boolean;
	}

	let { label, breakdown, slim = false }: Props = $props();
</script>

<span class="bar" class:slim role="img" aria-label="{label} gender distribution">
	{#each GENDER_SEGMENTS as seg (seg.key)}
		{@const p = genderPct(breakdown[seg.key], breakdown.total)}
		{#if p > 0}
			<span class="segment" style="--pct: {p}%; --seg: var({seg.color});"></span>
		{/if}
	{/each}
</span>

<style lang="postcss">
	@reference "../../../../app.css";

	.bar {
		@apply flex overflow-hidden rounded-full;
		height: 1rem;
		gap: 2px;
		background-color: var(--surface-sunken);
	}

	.slim {
		height: 0.75rem;
	}

	.segment {
		@apply h-full;
		width: var(--pct);
		background-color: var(--seg);
	}
</style>
