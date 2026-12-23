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
		/** The text can change once: on the narrowest screens the row keeps two lines of height. */
		reserve?: boolean;
	}

	let { tone, label, value, said, reserve = false }: Props = $props();
</script>

<li
	class="status-row"
	class:status-row--info={tone === 'neutral'}
	class:status-row--reserve={reserve}
>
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

	/* From 375px every late line fits on one line (verdictCard.ts). */
	@media (max-width: 23.4rem) {
		.status-row--reserve {
			min-height: 3rem;
		}
	}

	.text {
		@apply flex-1 min-w-0;
		overflow-wrap: anywhere;
	}

	.value {
		@apply font-semibold whitespace-nowrap;
	}
</style>
