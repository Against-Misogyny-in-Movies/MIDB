<script lang="ts">
	import Badge from '#lib/components/ui/badge.svelte';
	import type { BadgeTone } from '#lib/media/utils/tones.ts';

	interface Props {
		items: { label: string; tone: BadgeTone }[];
	}

	let { items }: Props = $props();

	/** The row's title counts them all. */
	const MAX = 3;
</script>

<span class="badges">
	{#each items.slice(0, MAX) as item (item.label)}
		<Badge size="md" tone={item.tone}>{item.label}</Badge>
	{/each}
</span>

<style lang="postcss">
	@reference "../../../../app.css";

	/* One line high: a badge that does not fit wraps out of sight, so the row's height is fixed. */
	.badges {
		@apply flex flex-wrap overflow-hidden;
		gap: 6px;
		height: 1.75rem;
	}

	.badges > :global(.badge) {
		@apply block truncate;
		max-width: 100%;
	}

	@media (min-width: 768px) {
		.badges {
			@apply justify-end;
		}
	}
</style>
