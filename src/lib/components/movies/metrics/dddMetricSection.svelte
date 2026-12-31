<script lang="ts">
	import type { Snippet } from 'svelte';
	import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';
	import PreviewBadges from '#lib/components/movies/sections/previewBadges.svelte';
	import DddTags from './dddTags.svelte';
	import DddCategoryFilter from './dddCategoryFilter.svelte';
	import type { DddStatus } from '#lib/media/utils/dddStatus.ts';
	import { dddUrl } from '#lib/media/utils/metrics.ts';
	import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';

	interface Props {
		ddd: DddResult | null;
		visibleTags: TriggerTag[];
		status: DddStatus;
		/** The season and episode pickers, on a series with warnings by episode. */
		selector?: Snippet;
	}

	let { ddd, visibleTags, status, selector }: Props = $props();

	let selectedCategory = $state<string | null>(null);

	// Reset filter when the tag set changes (e.g. episode switch)
	$effect(() => {
		void visibleTags;
		selectedCategory = null;
	});

	const emptyNote = $derived(
		status.state === 'byEpisode'
			? 'Every warning is about one season or episode. Picking a season lists its warnings.'
			: status.state === 'noneSelected'
				? 'Other seasons or episodes have warnings.'
				: 'No warnings on Does the Dog Die.'
	);

	const filteredTags = $derived(
		selectedCategory === null
			? visibleTags
			: visibleTags.filter((t) => t.category === selectedCategory)
	);
	/** The same on every state of the row. The warnings arrive late, so their badges have a place. */
	const row = {
		id: 'ddd',
		source: 'Does the Dog Die',
		icon: 'ri-alarm-warning-fill',
		hue: 'var(--src-ddd)',
		late: 'preview'
	} as const;
</script>

{#snippet preview()}
	<PreviewBadges items={visibleTags.map((t) => ({ label: t.doesName, tone: 'neutral' }))} />
{/snippet}

{#if status.state === 'missing'}
	<SourceRow {...row} title={status.label} />
{:else}
	<SourceRow
		{...row}
		title={status.label}
		preview={visibleTags.length > 0 ? preview : undefined}
		busy={status.state === 'loading'}
		sourceLabel="DoesTheDogDie.com"
		sourceHref={dddUrl(ddd?.itemId ?? null)}
	>
		{#if ddd === null}
			<div class="skeleton" role="status">
				<span class="sr-only">Loading warnings</span>
				<div class="skeleton-row"></div>
				<div class="skeleton-row"></div>
				<div class="skeleton-row"></div>
			</div>
		{:else}
			{#if selector || visibleTags.length > 0}
				<div class="controls">
					{@render selector?.()}
					{#if visibleTags.length > 0}
						<DddCategoryFilter
							tags={visibleTags}
							{selectedCategory}
							onchange={(cat) => (selectedCategory = cat)}
						/>
					{/if}
				</div>
			{/if}
			{#if visibleTags.length > 0}
				<DddTags tags={filteredTags} />
			{:else}
				<p class="no-data">{emptyNote}</p>
			{/if}
		{/if}
	</SourceRow>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	.no-data {
		@apply text-ink-muted;
	}

	.controls {
		@apply flex flex-wrap items-center gap-md;
	}

	.controls:empty {
		display: none;
	}

	.skeleton {
		@apply flex flex-col;
	}

	.skeleton-row {
		@apply border-b border-border;
		height: 2.375rem;
		background: linear-gradient(var(--surface-sunken), var(--surface-sunken)) left center / 40%
			0.75rem no-repeat;
		animation: pulse 1.6s ease-in-out infinite;
	}

	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skeleton-row {
			animation: none;
		}
	}
</style>
