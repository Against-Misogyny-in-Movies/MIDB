<script lang="ts">
	import type { CatalogueCounts } from '#lib/media/types/landing.ts';

	interface Props {
		/** The stored totals; null when the database did not answer. */
		counts: CatalogueCounts | null;
	}

	let { counts }: Props = $props();

	const fmt = (n: number) => n.toLocaleString('en-US');

	// `lead` is the largest text of a cell: a total where MIDB stores one, else what the source holds.
	const sources = $derived([
		{
			id: 'bechdel',
			name: 'Bechdel Test',
			icon: 'ri-chat-3-fill',
			lead: counts ? fmt(counts.bechdelRatings) : 'Films',
			unit: counts ? 'films rated' : 'rated',
			detail: 'Whether two named women talk to each other about something other than a man.',
			domain: 'bechdeltest.com',
			href: 'https://bechdeltest.com'
		},
		{
			id: 'um',
			name: 'Unconsenting Media',
			icon: 'ri-flag-2-fill',
			lead: counts ? fmt(counts.umEntries) : 'Flags',
			unit: counts ? 'films and series' : 'for films and series',
			detail:
				'Eight flags for sexual violence, such as rape or sexual harassment, and one for no rape or sexual assault.',
			domain: 'unconsentingmedia.org',
			href: 'https://www.unconsentingmedia.org'
		},
		{
			id: 'ddd',
			name: 'Does the Dog Die',
			icon: 'ri-alarm-warning-fill',
			lead: 'Hundreds',
			unit: 'of trigger warnings',
			detail: 'Yes or no votes from its visitors, fetched live and kept for an hour.',
			domain: 'doesthedogdie.com',
			href: 'https://www.doesthedogdie.com'
		},
		{
			id: 'tmdb',
			name: 'TMDB',
			icon: 'ri-film-fill',
			lead: 'Credits',
			unit: 'with recorded gender',
			detail: 'The cast and crew of each title, and each person’s gender where TMDB records it.',
			domain: 'themoviedb.org',
			href: 'https://www.themoviedb.org'
		}
	]);
</script>

<ul class="card grid-card">
	{#each sources as source (source.id)}
		<li>
			<div class="head">
				<span class="disk" style="--hue: var(--src-{source.id}); --disk: 2rem" aria-hidden="true">
					<i class={source.icon}></i>
				</span>
				<span class="name">{source.name}</span>
				<a href={source.href} target="_blank" rel="noopener noreferrer">
					<span class="domain">{source.domain}</span>
					<i class="ri-arrow-right-up-line" aria-hidden="true"></i>
				</a>
			</div>
			<p class="figure"><span class="lead">{source.lead}</span> {source.unit}</p>
			<p class="detail">{source.detail}</p>
		</li>
	{/each}
</ul>

<style lang="postcss">
	@reference "../../../app.css";

	/* One card, its cells separated by hairlines: rows on a phone, two by two from 40rem. */
	.grid-card {
		@apply grid list-none m-0 p-0;
	}

	/* A cell lays itself out by its width in rem, so enlarged text folds it as a narrow one does. */
	li {
		@apply flex flex-col;
		container-type: inline-size;
		gap: 4px;
		min-width: 0;
		padding: 10px 20px 18px;
	}

	li + li {
		border-top: 1px solid var(--border);
	}

	/* The link covers the whole row, so the name is part of its target. */
	.head {
		@apply relative flex items-center;
		gap: 10px;
		min-height: 2.75rem;
	}

	.name {
		font-weight: 600;
	}

	a {
		@apply inline-flex items-center no-underline text-sm text-ink-muted;
		gap: 4px;
		margin-left: -4px;
		font-weight: 500;
		transition: color 0.15s ease;
	}

	a::after {
		@apply absolute inset-0;
		border-radius: 8px;
		content: '';
	}

	.head:hover a {
		color: var(--ink);
	}

	a:focus-visible {
		outline: none;
	}

	a:focus-visible::after {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}

	/* Where the row is too narrow for both, the arrow follows the name and the domain is read out. */
	.domain {
		@apply sr-only;
	}

	.figure {
		@apply flex flex-wrap items-baseline;
		gap: 0 10px;
		font-weight: 600;
	}

	.lead {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.875rem;
		line-height: 1.15;
		letter-spacing: -0.02em;
	}

	.detail {
		font-size: 0.9375rem;
		line-height: 1.5;
		color: var(--ink-muted);
		text-wrap: pretty;
	}

	@media (min-width: 40rem) {
		.grid-card {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		li {
			gap: 10px;
			padding: 20px 28px 28px;
		}

		li:nth-child(2) {
			border-top: 0;
		}

		li:nth-child(even) {
			border-left: 1px solid var(--border);
		}

		/* The unit goes under the lead until every cell has room for both, so rows stay level. */
		.figure {
			@apply flex-col;
			font-size: 1.125rem;
		}

		.lead {
			font-size: clamp(2rem, 0.75rem + 3.2vw, 3rem);
			line-height: 1.05;
		}
	}

	/* Enlarged text on a phone: the name and the arrow need the disk's room. */
	@container (max-width: 12rem) {
		.disk {
			display: none;
		}
	}

	@container (min-width: 24rem) {
		.figure {
			@apply flex-row;
		}

		a {
			margin-left: auto;
		}

		.domain {
			@apply not-sr-only;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		a {
			transition: none;
		}
	}
</style>
