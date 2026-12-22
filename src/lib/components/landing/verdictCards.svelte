<script lang="ts">
	import Badge from '#lib/components/ui/badge.svelte';
	import { verdictBadgeTone } from '#lib/media/utils/tones.ts';
	import { REP_META, SAFETY_META } from '#lib/media/utils/verdict.ts';

	// A tier reads as it does on a title page; under its own heading a representation tier is one word.
	const verdicts = [
		{
			id: 'safety',
			title: 'Content safety',
			from: 'From Unconsenting Media and Does the Dog Die',
			sources: [
				{ id: 'um', icon: 'ri-flag-2-fill' },
				{ id: 'ddd', icon: 'ri-alarm-warning-fill' }
			],
			tiers: Object.values(SAFETY_META).map((meta) => ({ ...meta, name: meta.label }))
		},
		{
			id: 'representation',
			title: 'Representation',
			from: 'From TMDB credits and, for films, the Bechdel Test',
			sources: [
				{ id: 'tmdb', icon: 'ri-film-fill' },
				{ id: 'bechdel', icon: 'ri-chat-3-fill' }
			],
			tiers: [
				{ ...REP_META.strong, name: 'Strong' },
				{ ...REP_META.mixed, name: 'Mixed' },
				{ ...REP_META.poor, name: 'Poor' }
			]
		}
	];
</script>

<div class="cards">
	{#each verdicts as verdict (verdict.id)}
		<section class="card" aria-labelledby="verdict-{verdict.id}">
			<div class="head">
				<div>
					<h3 id="verdict-{verdict.id}">{verdict.title}</h3>
					<p class="from">{verdict.from}</p>
				</div>
				<span class="disks" aria-hidden="true">
					{#each verdict.sources as source (source.id)}
						<span class="disk" style="--hue: var(--src-{source.id}); --disk: 1.75rem">
							<i class={source.icon}></i>
						</span>
					{/each}
				</span>
			</div>
			<ul class="tiers {verdict.id}">
				{#each verdict.tiers as tier (tier.label)}
					<li>
						<Badge tone={verdictBadgeTone(tier.tone)} size="md">{tier.name}</Badge>
						<span>{tier.summary}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
<p class="none">
	When the sources record too little, the verdict is <strong>Not enough data</strong>.
</p>

<style lang="postcss">
	@reference "../../../app.css";

	.cards {
		@apply grid;
		gap: 16px;
	}

	.card {
		@apply flex flex-col;
		container-type: inline-size;
		gap: 14px;
		padding: 20px 20px 6px;
	}

	.head {
		@apply flex flex-wrap items-center justify-between;
		gap: 12px;
	}

	/* The disks drop under the text only where it would get less than this. */
	.head > div {
		flex: 1 1 10rem;
		min-width: 0;
	}

	h3 {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1.375rem;
		line-height: 1.2;
		letter-spacing: -0.02em;
	}

	.from {
		@apply text-sm text-ink-muted;
		margin-top: 4px;
	}

	.disks {
		@apply flex flex-shrink-0;
		gap: 4px;
	}

	/* The badge column is as wide as the card's longest tier. */
	.tiers {
		@apply grid list-none m-0 p-0;
		grid-template-columns: max-content minmax(0, 1fr);
		column-gap: 20px;
	}

	li {
		@apply grid items-baseline;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		justify-items: start;
		padding-block: 12px;
		border-top: 1px solid var(--border);
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	/* The safety tiers' names leave too little room beside them in a narrow card. */
	@container (max-width: 25rem) {
		.safety li {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 6px;
		}
	}

	@container (max-width: 15rem) {
		li {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 6px;
		}
	}

	.none {
		margin-top: 16px;
		font-size: 0.9375rem;
		color: var(--ink-muted);
	}

	.none strong {
		font-weight: 600;
		color: var(--ink);
	}

	@media (min-width: 768px) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.card {
			padding: 28px 28px 14px;
		}

		li {
			padding-block: 14px;
		}
	}
</style>
