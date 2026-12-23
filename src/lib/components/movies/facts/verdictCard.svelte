<script lang="ts">
	import StatusRow from '#lib/components/movies/metrics/statusRow.svelte';
	import type { VerdictCardView } from '#lib/media/utils/verdictCard.ts';
	import { toneTokens, type VerdictTone } from '#lib/media/utils/verdict.ts';

	interface Props {
		card: VerdictCardView;
	}

	let { card }: Props = $props();

	/** A figure's marker, in words: the label alone does not say whether 41% is good. */
	const SAID: Partial<Record<VerdictTone, string>> = {
		danger: 'poor',
		warn: 'mixed',
		success: 'strong'
	};
</script>

<!-- The lines are the same in number before and after Does the Dog Die answers (verdictCard.ts),
     so the answer never moves the page. -->
<div class="card verdict" aria-busy={card.busy || undefined}>
	<h2>
		<span class="axis">{card.axis}<span class="sr-only">: </span></span>
		<span class="tier display" style="--tone: var({toneTokens(card.tone).fg})">{card.label}</span>
	</h2>
	<ul class="reasons">
		{#each card.reasons as reason, i (i)}
			<StatusRow {...reason} said={reason.value && SAID[reason.tone]} />
		{/each}
		{#if card.more > 0}
			<li class="more">
				<a class="link" href="#unconsenting">
					{card.more} more concern{card.more === 1 ? '' : 's'}
				</a>
			</li>
		{/if}
		{#if card.last}<StatusRow {...card.last} />{/if}
	</ul>
</div>

<style lang="postcss">
	@reference "../../../../app.css";

	.verdict {
		@apply flex flex-col;
		gap: 12px;
		padding: 16px;
	}

	h2 {
		@apply flex flex-col font-normal;
	}

	.axis {
		@apply text-ink-muted;
	}

	.tier {
		font-size: 1.5rem;
		line-height: 1.2;
		color: var(--tone);
		transition: color 0.15s ease;
	}

	.reasons {
		@apply flex flex-col list-none m-0 p-0;
		gap: 8px;
	}

	/* Under the labels: the marker's width and its gap. */
	.more {
		padding-left: calc(1.5rem + 12px);
	}

	@media (min-width: 768px) {
		.verdict {
			padding: 24px;
		}

		.tier {
			font-size: 1.75rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tier {
			transition: none;
		}
	}
</style>
