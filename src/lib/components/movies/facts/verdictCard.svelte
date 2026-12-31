<script lang="ts">
	import StatusRow from '#lib/components/movies/metrics/statusRow.svelte';
	import type { VerdictCardView, VerdictReason } from '#lib/media/utils/verdictCard.ts';
	import { verdictBadgeTone } from '#lib/media/utils/tones.ts';
	import type { VerdictTone } from '#lib/media/utils/verdict.ts';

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

{#snippet row({ label, value, tone, late }: VerdictReason)}
	<StatusRow
		{label}
		{value}
		tone={value && tone === 'warn' ? 'mixed' : tone}
		said={value && SAID[tone]}
		reserve={late}
	/>
{/snippet}

<!-- The lines are the same in number before and after Does the Dog Die answers (verdictCard.ts),
     so the answer never moves the page. -->
<div class="verdict" aria-busy={card.busy || undefined}>
	<h2>
		<span class="axis">{card.axis}<span class="sr-only">: </span></span>
		<span class="tier display">
			<span class="highlight tone-{verdictBadgeTone(card.tone)}">{card.label}</span>
		</span>
	</h2>
	<ul class="reasons">
		{#each card.reasons as reason, i (i)}
			{@render row(reason)}
		{/each}
		{#if card.more > 0}
			<li class="more">
				<a class="link" href="#unconsenting">
					{card.more} more concern{card.more === 1 ? '' : 's'}
				</a>
			</li>
		{/if}
		{#if card.last}{@render row(card.last)}{/if}
	</ul>
</div>

<style lang="postcss">
	@reference "../../../../app.css";

	.verdict {
		@apply flex flex-col;
		gap: 14px;
	}

	h2 {
		@apply flex flex-col font-normal;
	}

	.axis {
		@apply text-ink-muted;
	}

	.tier {
		font-size: 1.75rem;
		line-height: 1.25;
	}

	.reasons {
		@apply flex flex-col list-none m-0 p-0;
		gap: 8px;
	}

	/* Under the labels: the marker's width and its gap. */
	.more {
		padding-left: calc(1.5rem + 12px);
	}

	/* A touch target of 44px that the row's height does not show. */
	@media (pointer: coarse) {
		.more a {
			@apply inline-block;
			padding-block: 10px;
			margin-block: -10px;
		}
	}

	@media (min-width: 768px) {
		.tier {
			font-size: 2rem;
		}
	}
</style>
