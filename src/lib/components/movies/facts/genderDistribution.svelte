<script lang="ts">
	import type { GenderBreakdown } from '#lib/media/types/media.ts';
	import GenderBar, { GENDER_SEGMENTS, genderPct } from './genderBar.svelte';

	interface Props {
		/** "Cast" or "Crew": labels the bar and the empty-state copy. */
		label: string;
		breakdown: GenderBreakdown;
	}

	let { label, breakdown }: Props = $props();
</script>

{#if breakdown.total === 0}
	<p class="empty">No {label.toLowerCase()} data.</p>
{:else}
	<div class="distribution">
		<GenderBar {label} {breakdown} />

		<ul class="legend">
			{#each GENDER_SEGMENTS.filter((s) => breakdown[s.key] > 0) as seg (seg.key)}
				<li class="legend-item">
					<span class="swatch" style="--seg: var({seg.color});" aria-hidden="true"></span>
					<span>{seg.label}</span>
					<span class="count tabular-nums"
						>{breakdown[seg.key]}
						<span class="pct">({genderPct(breakdown[seg.key], breakdown.total)}%)</span></span
					>
				</li>
			{/each}
		</ul>
	</div>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	.distribution {
		@apply flex flex-col gap-sm;
	}

	.empty {
		@apply text-ink-muted;
	}

	.legend {
		@apply flex flex-wrap gap-x-lg gap-y-xs list-none p-0 m-0;
	}

	.legend-item {
		@apply flex items-center gap-xs;
	}

	.swatch {
		@apply inline-block rounded-full shrink-0;
		width: 0.625rem;
		height: 0.625rem;
		background-color: var(--seg);
	}

	.count {
		@apply font-medium text-ink;
	}

	.pct {
		@apply font-normal text-ink-muted;
	}
</style>
