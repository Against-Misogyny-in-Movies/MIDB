<script lang="ts">
	import { resolve } from '$app/paths';
	import type { LandingList } from '#lib/media/types/landing.ts';
	import { tmdbImageUrl } from '#lib/media/utils/tmdbImage.ts';
	import { safetyTierTone } from '#lib/media/utils/tones.ts';
	import type { FilmReelState } from './filmReel.svelte.js';

	interface Props {
		reel: FilmReelState;
		rotating: boolean;
		reducedMotion: boolean;
	}

	let { reel, rotating, reducedMotion }: Props = $props();

	/** How long each film stays before the next. */
	const SECONDS = 7;
	const LABELS: Record<LandingList, string> = {
		popular: 'Popular',
		independent: 'Independent'
	};
	// The list is in the address, so a link can open either one. Popular is the default.
	const HREFS: Record<LandingList, string> = {
		popular: resolve('/'),
		independent: `${resolve('/')}?list=independent`
	};
	// What each list holds: `db/scripts/sync/sync-landing.ts` stores the films, and each page load
	// draws from them (`#lib/server/data/landing-films.ts`).
	const NOTES: Record<LandingList, string> = {
		popular:
			'A random pick from the most popular films on TMDB with a Bechdel Test rating or an Unconsenting Media entry.',
		independent:
			'A random pick from the next most popular films, leaving out those from major studios.'
	};

	// A still that fails to load leaves its plain plate, not the browser's broken-image icon. The
	// listener is attached, because the content security policy blocks an inline `onerror`.
	const hideBroken = (img: HTMLImageElement) => {
		const hide = () => (img.style.visibility = 'hidden');
		if (img.complete && img.naturalWidth === 0) return void hide();
		img.addEventListener('error', hide);
	};

	let strip = $state<HTMLElement | null>(null);

	// On a phone the reel scrolls sideways: a film that becomes the shown one is brought into it.
	// Only the reel scrolls, never the page, and not for the film the page opens with.
	let opened = false;
	$effect(() => {
		void reel.list;
		const card = strip?.children[reel.index];
		if (opened && strip && card instanceof HTMLElement) {
			strip.scrollTo?.({
				left: card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2,
				behavior: reducedMotion ? 'auto' : 'smooth'
			});
		}
		opened = true;
	});
</script>

<section
	class="reel"
	style="--seconds: {SECONDS}s"
	aria-label="Films"
	onfocusin={(event) => reel.focusIn(event)}
	onfocusout={() => (reel.focused = false)}
>
	<div class="bar">
		{#if reel.names.length > 1}
			<!-- Changing the list keeps the scroll position and the focus. -->
			<div class="lists" role="group" aria-label="Film list" data-sveltekit-reset="false">
				{#each reel.names as name (name)}
					<a
						href={HREFS[name]}
						aria-current={name === reel.list ? 'true' : undefined}
						onclick={() => (reel.picked = true)}
					>
						{LABELS[name]}
					</a>
				{/each}
			</div>
		{/if}
		{#if reel.films.length > 1}
			<button
				type="button"
				class="switch"
				role="switch"
				aria-checked={reel.rotating}
				onclick={() => (reel.rotating = !reel.rotating)}
			>
				Rotate films
				<span class="track" aria-hidden="true"><span class="thumb"></span></span>
			</button>
		{/if}
	</div>

	<ul
		class="strip"
		bind:this={strip}
		onpointerenter={(event) => reel.hover(event)}
		onpointerleave={(event) => reel.hover(event)}
	>
		{#each reel.films as film, i (film.tmdbId)}
			<li>
				<button
					type="button"
					class="film"
					aria-pressed={i === reel.index}
					onclick={() => reel.pick(i)}
				>
					<span class="still">
						<img
							src={tmdbImageUrl('w780', film.backdropPath)}
							srcset="{tmdbImageUrl('w300', film.backdropPath)} 300w, {tmdbImageUrl(
								'w780',
								film.backdropPath
							)} 780w"
							sizes="(min-width: 768px) 244px, 168px"
							alt=""
							width="780"
							height="439"
							decoding="async"
							{@attach hideBroken}
						/>
						{#if i === reel.index}
							<!-- The timer: when the bar has filled, the next film shows. -->
							<span
								class="progress"
								class:running={rotating}
								class:paused={reel.paused}
								onanimationend={() => reel.next()}
								aria-hidden="true"
							></span>
						{/if}
					</span>
					<span class="name">{film.title}</span>
					<span class="verdict tone-{safetyTierTone(film.safety.tier)}">{film.safety.label}</span>
				</button>
			</li>
		{/each}
	</ul>

	<!-- Both notes share one cell, so opening the other list moves nothing. -->
	<div class="notes">
		{#each reel.names as name (name)}
			<p class:active={name === reel.list}>{NOTES[name]}</p>
		{/each}
	</div>
</section>

<style lang="postcss">
	@reference "../../../app.css";

	.reel {
		@apply flex flex-col max-w-5xl mx-auto px-md;
		gap: 16px;
		/* Short, because the hero's fade already ends in the page's ground. */
		padding-top: 8px;
	}

	.bar {
		@apply flex flex-wrap items-center justify-between;
		gap: 12px;
	}

	/* ── List toggle ── */
	.lists {
		@apply inline-flex;
		gap: 2px;
		padding: 3px;
		border: 1px solid var(--border-strong);
		border-radius: 9999px;
		background-color: var(--surface-raised);
	}

	.lists a {
		@apply inline-flex items-center no-underline;
		height: 2.25rem;
		padding-inline: 18px;
		border-radius: 9999px;
		color: var(--ink);
		font-size: 0.875rem;
		font-weight: 600;
		transition: background-color 0.15s ease;
	}

	.lists a:hover {
		background-color: var(--surface-sunken);
	}

	.lists a[aria-current] {
		background-color: var(--ink);
		color: var(--on-ink);
	}

	/* ── Rotation switch ── */
	.switch {
		@apply inline-flex items-center border-0 p-0 cursor-pointer;
		gap: 8px;
		height: 2.25rem;
		background: none;
		color: var(--ink-muted);
		font-size: 0.875rem;
		font-weight: 500;
		transition: color 0.15s ease;
	}

	.switch:hover {
		color: var(--ink);
	}

	.track {
		width: 34px;
		height: 20px;
		padding: 2px;
		border-radius: 9999px;
		background-color: var(--ink-muted);
		transition: background-color 0.15s ease;
	}

	.thumb {
		@apply block;
		width: 16px;
		height: 16px;
		border-radius: 9999px;
		background-color: var(--surface-raised);
		transition: transform 0.15s ease;
	}

	.switch[aria-checked='true'] .track {
		background-color: var(--brand);
	}

	.switch[aria-checked='true'] .thumb {
		transform: translateX(14px);
	}

	/* ── Films: a strip that scrolls sideways on a phone, four across from 768px ── */
	.strip {
		@apply relative flex list-none;
		gap: 12px;
		/* Room for the rings and the focus outline inside the scroller, out to the screen's edges. */
		margin: -6px calc(-1 * var(--spacing-md));
		padding: 6px var(--spacing-md);
		overflow-x: auto;
		scrollbar-width: none;
	}

	.strip li {
		flex: none;
		width: 168px;
	}

	.film {
		@apply block w-full border-0 p-0 text-left cursor-pointer;
		background: none;
		border-radius: 8px;
		color: var(--ink-muted);
	}

	.still {
		@apply relative block overflow-hidden;
		aspect-ratio: 16 / 9;
		border-radius: 8px;
		background-color: var(--surface-sunken);
		box-shadow: 0 0 0 2px var(--border-strong);
		transition: box-shadow 0.15s ease;
	}

	.film:hover .still {
		box-shadow: 0 0 0 2px var(--ink-muted);
	}

	.film[aria-pressed='true'] .still {
		box-shadow: 0 0 0 2px var(--brand);
	}

	.still img {
		@apply block w-full h-full object-cover;
		filter: grayscale(1);
	}

	.progress {
		@apply absolute inset-x-0 bottom-0;
		height: 4px;
		transform-origin: left;
		background-color: var(--brand);
	}

	.progress.running {
		animation: fill var(--seconds) linear forwards;
	}

	.progress.paused {
		animation-play-state: paused;
	}

	@keyframes fill {
		from {
			transform: scaleX(0);
		}
		to {
			transform: scaleX(1);
		}
	}

	.name {
		@apply block truncate;
		margin-top: 8px;
		font-size: 0.875rem;
		font-weight: 600;
		transition: color 0.15s ease;
	}

	.film:hover .name,
	.film[aria-pressed='true'] .name {
		color: var(--ink);
	}

	.verdict {
		@apply block;
		margin-top: 2px;
		color: var(--tone);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	/* ── Notes ── */
	.notes {
		@apply grid;
	}

	.notes p {
		@apply text-xs text-ink-muted;
		grid-area: 1 / 1;
		visibility: hidden;
	}

	.notes p.active {
		visibility: visible;
	}

	@media (min-width: 768px) {
		.strip {
			@apply grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 16px;
			overflow: visible;
		}

		.strip li {
			width: auto;
		}
	}

	/* A 44px touch target, as on the buttons. */
	@media (pointer: coarse) {
		.lists a,
		.switch {
			height: 2.75rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.progress.running {
			animation: none;
		}

		/* Nothing rotates, so there is nothing to switch. */
		.switch {
			display: none;
		}

		.lists a,
		.track,
		.thumb,
		.still,
		.name {
			transition: none;
		}
	}
</style>
