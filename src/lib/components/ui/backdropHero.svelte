<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Names the section for screen readers. */
		label?: string;
		/** The backdrop images, stacked. Without any the hero is the plain dark ground. */
		pictures?: Snippet;
		/** Small text runs across the whole width, so the scrim stays strong further right. */
		dense?: boolean;
		/** Ends in `padding-bottom: var(--fade)`, so no text lies on the fade. */
		children: Snippet;
	}

	let { label, pictures, dense = false, children }: Props = $props();
</script>

<div class="frame">
	<!-- Dark in both themes, because its text sits on the backdrop's scrim. -->
	<section class="hero on-dark" class:dense aria-label={label}>
		{#if pictures}
			<div class="backdrops" aria-hidden="true">{@render pictures()}</div>
		{/if}
		{@render children()}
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
		background-color: var(--surface);
		/* The header lies over the hero's top (+layout.svelte). */
		padding-top: 4rem;
	}

	/* ── Backdrop: black and white, so only the text over it carries colour ── */
	.backdrops {
		@apply absolute inset-0 overflow-hidden;
		isolation: isolate;
		background-color: var(--surface);
	}

	.backdrops > :global(img) {
		@apply absolute inset-0 w-full h-full object-cover;
		object-position: 50% 30%;
		filter: grayscale(1);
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

	.dense .backdrops::after {
		background: linear-gradient(
			to bottom,
			rgb(20 18 23 / 0.5) 0,
			rgb(20 18 23 / 0.78) 38%,
			rgb(20 18 23 / 0.94) 100%
		);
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

	@media (min-width: 768px) {
		.frame {
			--fade: 7rem;
		}
	}

	/* Wide enough for the text to leave the picture's right side free. */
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

		.dense .backdrops::after {
			background:
				linear-gradient(to bottom, rgb(20 18 23 / 0.5) 0, rgb(20 18 23 / 0) 26%),
				linear-gradient(
					to top right,
					rgb(20 18 23 / 0.94) 22%,
					rgb(20 18 23 / 0.8) 58%,
					rgb(20 18 23 / 0.25) 100%
				);
		}
	}
</style>
