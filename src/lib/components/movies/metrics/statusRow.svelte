<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import StatusMarker from './statusMarker.svelte';

	interface Props {
		tone: ComponentProps<typeof StatusMarker>['tone'];
		label: string;
		/** A figure at the row's end. */
		value?: string;
		/** What the marker shows, for screen readers, when the label does not say it. */
		said?: string;
	}

	let { tone, label, value, said }: Props = $props();
</script>

<li class="status-row" class:status-row--info={tone === 'neutral'}>
	<StatusMarker {tone} />
	<span class="text">{label}</span>
	{#if value}<span class="value tabular-nums">{value}</span>{/if}
	{#if said}<span class="sr-only">({said})</span>{/if}
</li>

<style lang="postcss">
	@reference "../../../../app.css";

	.status-row {
		@apply flex items-start;
		gap: 12px;
	}

	.status-row--info {
		@apply text-ink-muted;
	}

	.text {
		@apply flex-1 min-w-0;
		overflow-wrap: anywhere;
	}

	.value {
		@apply font-semibold whitespace-nowrap;
	}
</style>
