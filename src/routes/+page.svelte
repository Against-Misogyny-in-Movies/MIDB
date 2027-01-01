<script lang="ts">
	import type { PageData } from './$types';
	import { page } from '$app/state';
	import FilmFinding from '#lib/components/landing/filmFinding.svelte';
	import { keepLists } from '#lib/components/landing/keptLists.ts';
	import SourceGrid from '#lib/components/landing/sourceGrid.svelte';
	import VerdictCards from '#lib/components/landing/verdictCards.svelte';

	let { data }: { data: PageData } = $props();

	// A reader who opens a film and comes back finds the same films.
	const lists = $derived(keepLists(data.lists));
</script>

<svelte:head>
	<title>MIDB</title>
	<meta
		name="description"
		content="Sexual violence warnings and representation of women in films and series, from the Bechdel Test, Unconsenting Media, Does the Dog Die and TMDB."
	/>
</svelte:head>

<FilmFinding {lists} list={page.url.searchParams.get('list')} />

{#snippet heading(id: string, title: string, methodology: string)}
	<div class="heading">
		<h2 {id} class="display">{title}</h2>
		<a class="chip" href={methodology}>Methodology<span class="sr-only">: {title}</span></a>
	</div>
{/snippet}

<div class="landing">
	<p class="statement statement--lead">
		MIDB gives each title two verdicts from up to four sources.
	</p>

	<section aria-labelledby="sources-heading">
		{@render heading('sources-heading', 'Sources', '/resources#bechdel')}
		<SourceGrid counts={data.counts} />
	</section>

	<section aria-labelledby="verdicts-heading">
		{@render heading('verdicts-heading', 'Verdicts', '/resources#verdict')}
		<VerdictCards />
	</section>

	<section class="about" aria-label="About">
		<p class="statement">MIDB has no trackers, analytics or ads, and takes no investment.</p>
		<a
			class="chip"
			href="https://github.com/Against-Misogyny-in-Movies/MIDB"
			target="_blank"
			rel="noopener noreferrer"
			>Source code <i class="ri-arrow-right-up-line" aria-hidden="true"></i></a
		>
	</section>
</div>

<style lang="postcss">
	@reference "../app.css";

	/* The main column's width, which the hero above it leaves (`+layout.svelte`). Everything keeps
	   the hero's left edge. */
	.landing {
		@apply flex flex-col max-w-5xl mx-auto px-md;
		gap: clamp(3rem, 7vw, 5.5rem);
		margin-top: clamp(2.5rem, 6vw, 4.5rem);
	}

	.statement {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: clamp(1.25rem, 2.4vw, 1.5rem);
		line-height: 1.3;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.statement--lead {
		max-width: 56rem;
		font-size: clamp(1.5rem, 1.1rem + 1.7vw, 2.125rem);
		line-height: 1.25;
	}

	.heading {
		@apply flex flex-wrap items-center justify-between;
		gap: 8px 16px;
		margin-bottom: clamp(1rem, 2.4vw, 1.5rem);
	}

	h2 {
		font-size: clamp(1.75rem, 1.4rem + 1.4vw, 2.125rem);
	}

	.about {
		@apply flex flex-wrap items-center justify-between;
		gap: 14px 24px;
	}
</style>
