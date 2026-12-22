<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { filmSentence } from '#lib/media/utils/filmSentence.ts';
	import { tmdbImageUrl } from '#lib/media/utils/tmdbImage.ts';
	import type { FilmReelState } from './filmReel.svelte.js';

	interface Props {
		reel: FilmReelState;
		/** Whether the reel moves on by itself, so the next backdrop loads ahead. */
		rotating: boolean;
	}

	let { reel, rotating }: Props = $props();

	const sentences = $derived(reel.all.map((film) => ({ film, sentence: filmSentence(film) })));

	// A backdrop is requested once its film is shown or about to be, and fades in when it has
	// loaded. Until then, or when it fails, the film shows on the plain dark ground: another
	// film's picture would put the finding on the wrong film. The server renders the first one.
	const first = untrack(() => reel.film?.tmdbId);
	const requested = new SvelteSet<number>(first === undefined ? [] : [first]);
	const loaded = new SvelteSet<number>(requested);
	const active = $derived(reel.film?.tmdbId);

	// Listeners are attached here, not as `onload` attributes: Svelte renders those into the HTML
	// as inline handlers, which the content security policy blocks.
	const whenLoaded = (id: number) => (img: HTMLImageElement) => {
		const failed = () => loaded.delete(id);
		if (img.complete) return void (img.naturalWidth > 0 ? loaded.add(id) : failed());
		img.addEventListener('load', () => loaded.add(id));
		img.addEventListener('error', failed);
	};

	$effect(() => {
		if (active === undefined) return;
		requested.add(active);
		if (rotating && reel.following) requested.add(reel.following.tmdbId);
	});
</script>

<div class="frame">
	<!-- Dark in both themes, because its text sits on the backdrop's scrim. -->
	<section class="hero" class:empty={!reel.film} aria-label="Introduction">
		<div class="backdrops" aria-hidden="true">
			{#each reel.all as film (film.tmdbId)}
				{#if requested.has(film.tmdbId)}
					<img
						class:shown={film.tmdbId === active && loaded.has(film.tmdbId)}
						src={tmdbImageUrl('w1280', film.backdropPath)}
						alt=""
						width="1280"
						height="720"
						fetchpriority={film.tmdbId === first ? 'high' : undefined}
						decoding="async"
						{@attach whenLoaded(film.tmdbId)}
					/>
				{/if}
			{/each}
		</div>

		<div class="content">
			{#if reel.film}
				<!-- Every sentence sits in the same grid cell, so the cell is as tall as the longest one
				     and changing the film moves nothing. -->
				<div
					class="finding"
					role="group"
					aria-label="Film shown"
					aria-live={reel.picked ? 'polite' : 'off'}
					data-testid="hero-headline"
					onpointerenter={(event) => reel.hover(event)}
					onpointerleave={(event) => reel.hover(event)}
					onfocusin={(event) => reel.focusIn(event)}
					onfocusout={() => (reel.focused = false)}
				>
					{#each sentences as { film, sentence } (film.tmdbId)}
						<p class:active={film.tmdbId === active} inert={film.tmdbId !== active}>
							<a href={resolve('/movie/[movieId]', { movieId: String(film.tmdbId) })}
								>{film.title}</a
							>
							<mark class="highlight tone-{sentence.safety.tone}">{sentence.safety.text}</mark>
							{sentence.joiner}
							<mark class="highlight tone-{sentence.bechdel.tone}">{sentence.bechdel.text}</mark>.
						</p>
					{/each}
				</div>
			{/if}
			<h1 data-testid={reel.film ? undefined : 'hero-headline'}>
				MIDB checks films and series for sexual violence, trigger warnings and representation of
				women.
			</h1>
		</div>
	</section>
	<!-- Outside the dark section, so its colour is the page's own in either theme. -->
	<div class="fade" aria-hidden="true"></div>
</div>

<style lang="postcss">
	@reference "../../../app.css";

	/* The fade's height is also the hero's foot, so no text lies on the fade. */
	.frame {
		--fade: 5.5rem;
		@apply relative;
	}

	.hero {
		@apply relative;
		color-scheme: dark;
		color: var(--ink);
		background-color: var(--surface);
		/* The header lies over the hero's top. */
		padding-top: 4rem;
	}

	/* ── Backdrop: black and white, so only the finding carries colour ── */
	.backdrops {
		@apply absolute inset-0 overflow-hidden;
		isolation: isolate;
		background-color: var(--surface);
	}

	/* Text stays legible over any picture: the first layer caps its highlights and leaves the
	   rest as it is, so the scrim over it can stay light. */
	.backdrops::before,
	.backdrops::after {
		@apply absolute inset-0;
		z-index: 1;
		content: '';
	}

	.backdrops::before {
		background-color: rgb(128 128 128);
		mix-blend-mode: darken;
	}

	.backdrops::after {
		background: linear-gradient(
			to bottom,
			rgb(20 18 23 / 0.55) 0,
			rgb(20 18 23 / 0.62) 40%,
			rgb(20 18 23 / 0.9) 100%
		);
	}

	.empty .backdrops {
		display: none;
	}

	img {
		@apply absolute inset-0 w-full h-full object-cover;
		object-position: 50% 30%;
		filter: grayscale(1);
		opacity: 0;
		transition: opacity 0.6s ease;
	}

	img.shown {
		opacity: 1;
	}

	.content {
		@apply relative flex flex-col justify-end max-w-5xl mx-auto px-md;
		gap: 16px;
		min-height: 29.375rem;
		padding-block: 1.5rem var(--fade);
	}

	/* ── Fade into the page: eased, so neither end of it shows as a line ── */
	.fade {
		@apply absolute inset-x-0 bottom-0 pointer-events-none;
		height: var(--fade);
		background: linear-gradient(
			to top,
			var(--surface) 0,
			color-mix(in srgb, var(--surface) 88%, transparent) 20%,
			color-mix(in srgb, var(--surface) 50%, transparent) 50%,
			color-mix(in srgb, var(--surface) 12%, transparent) 80%,
			transparent 100%
		);
	}

	/* ── Finding ── */
	.finding {
		@apply grid;
	}

	.finding p {
		grid-area: 1 / 1;
		align-self: end;
		min-width: 0;
		max-width: 56.25rem;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: clamp(2rem, 1.1rem + 3.6vw, 3.125rem);
		line-height: 1.16;
		letter-spacing: -0.02em;
		overflow-wrap: break-word;
		text-wrap: balance;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.3s ease,
			visibility 0s linear 0.3s;
	}

	.finding p.active {
		opacity: 1;
		visibility: visible;
		transition-delay: 0s;
	}

	.finding a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-decoration-thickness: 0.05em;
		text-underline-offset: 0.13em;
		transition: color 0.15s ease;
	}

	.finding a:hover {
		color: var(--brand);
	}

	/* The shared stroke is mixed for a page ground; over the scrim it is the tone itself. */
	.finding .highlight {
		box-shadow: inset 0 -0.34em 0 color-mix(in oklab, var(--tone) 24%, transparent);
	}

	h1 {
		max-width: 40rem;
		font-size: 1rem;
		font-weight: 500;
		line-height: 1.45;
	}

	/* Without films the heading is the hero. */
	.empty .content {
		min-height: 15rem;
	}

	.empty h1 {
		max-width: 50rem;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: clamp(1.75rem, 1rem + 3vw, 2.75rem);
		line-height: 1.16;
	}

	@media (min-width: 768px) {
		.frame {
			--fade: 7rem;
		}

		.content {
			gap: 20px;
			min-height: 28.75rem;
		}

		.hero:not(.empty) h1 {
			font-size: 1.1875rem;
		}
	}

	/* Wide enough for the sentence to leave the picture's right side free. */
	@media (min-width: 976px) {
		.backdrops::after {
			background:
				linear-gradient(to bottom, rgb(20 18 23 / 0.5) 0, rgb(20 18 23 / 0) 26%),
				linear-gradient(
					to top right,
					rgb(20 18 23 / 0.9) 12%,
					rgb(20 18 23 / 0.7) 54%,
					rgb(20 18 23 / 0.2) 94%
				);
		}
	}

	/* A short window (a phone on its side, 200% zoom) keeps the heading on the first screen. */
	@media (max-height: 500px) {
		.content {
			min-height: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		img,
		.finding p,
		.finding a {
			transition: none;
		}
	}
</style>
