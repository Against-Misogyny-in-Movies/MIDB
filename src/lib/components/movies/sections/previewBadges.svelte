<script lang="ts">
	import Badge from '#lib/components/ui/badge.svelte';
	import type { BadgeTone } from '#lib/media/utils/tones.ts';

	interface Props {
		items: { label: string; tone: BadgeTone }[];
	}

	let { items }: Props = $props();

	/** The first two different labels: a series can have one warning on several episodes. */
	const shown = $derived(
		items
			.filter((item, i) => items.findIndex((other) => other.label === item.label) === i)
			.slice(0, 2)
	);
</script>

<!-- One badge, two where the row is wide, then how many are left. -->
<span class="badges">
	{#each shown as item, i (item.label)}
		<span class="item" class:wide={i > 0}
			><Badge size="md" tone={item.tone}>{item.label}</Badge></span
		>
	{/each}
	{#if items.length > 1}<span class="rest narrow">+{items.length - 1}</span>{/if}
	{#if items.length > shown.length}<span class="rest wide">+{items.length - shown.length}</span
		>{/if}
</span>

<style lang="postcss">
	@reference "../../../../app.css";

	/* One line high whatever it holds, so the row's height is fixed. */
	.badges {
		@apply flex items-center;
		gap: 6px;
		height: 1.75rem;
	}

	.item {
		@apply min-w-0;
	}

	.item > :global(.badge) {
		@apply block truncate;
	}

	.rest {
		@apply shrink-0 text-sm text-ink-muted tabular-nums;
	}

	@media (max-width: 975px) {
		.wide {
			display: none;
		}
	}

	@media (min-width: 976px) {
		.narrow {
			display: none;
		}
	}

	@media (min-width: 768px) {
		.badges {
			@apply justify-end;
		}
	}
</style>
