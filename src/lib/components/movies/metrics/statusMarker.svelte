<script lang="ts">
	import type { VerdictTone } from '#lib/media/utils/verdict.ts';

	interface Props {
		/** `brand` is a met step of a ladder, `off` an unmet one, `neutral` a line of information. */
		tone: VerdictTone | 'brand' | 'off';
	}

	let { tone }: Props = $props();

	const ICON = {
		danger: 'ri-alert-line',
		warn: 'ri-subtract-line',
		success: 'ri-check-line',
		brand: 'ri-check-line',
		off: 'ri-close-line',
		neutral: 'ri-information-line'
	} as const;
</script>

<!-- The marker of every status row (docs/architecture.md, Shared marker pattern). The glyphs
     differ as well as the colours, and the row's text says what it means. -->
<span class="marker marker--{tone}" aria-hidden="true"><i class={ICON[tone]}></i></span>

<style lang="postcss">
	@reference "../../../../app.css";

	.marker {
		@apply inline-flex items-center justify-center rounded-full text-sm shrink-0;
		width: 1.5rem;
		height: 1.5rem;
		color: var(--ink-muted);
	}

	.marker--danger {
		background-color: var(--danger-soft);
		color: var(--danger);
	}

	.marker--warn {
		background-color: var(--warn-soft);
		color: var(--warn);
	}

	.marker--success,
	.marker--brand {
		background-color: var(--success-soft);
		color: var(--success);
	}

	.marker--off {
		box-shadow: inset 0 0 0 1px var(--border);
	}

	.marker--neutral {
		@apply text-xl;
	}
</style>
