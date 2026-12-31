<script lang="ts">
	import type { Snippet } from 'svelte';
	import Image from '#lib/components/movies/media/image.svelte';
	import BackdropHero from '#lib/components/ui/backdropHero.svelte';
	import type { MediaDetail } from '#lib/media/types/media.ts';
	import { formatRuntime } from '#lib/media/utils/format.ts';
	import { tmdbImageUrl } from '#lib/media/utils/tmdbImage.ts';

	interface Props {
		media: MediaDetail;
		/** A film's length in minutes; 0 or absent shows none. */
		runtime?: number;
		/** The verdicts. */
		children: Snippet;
	}

	let { media, runtime = 0, children }: Props = $props();

	/** Past this many characters the title takes the smaller size. */
	const LONG_TITLE = 28;
	/** A longer word than this breaks beside the poster on a phone at the larger size. */
	const LONG_WORD = 10;

	const longWord = $derived(media.title.split(/\s+/).some((word) => word.length > LONG_WORD));

	const meta = $derived(
		[
			media.releaseDate.slice(0, 4),
			runtime ? formatRuntime(runtime) : '',
			media.genres.map((g) => g.name).join(', ')
		]
			.filter(Boolean)
			.join(' · ')
	);
</script>

<!-- Keyed, so the last title's picture is gone while the next one loads. A picture that fails
     draws nothing, which leaves the plain dark ground. -->
{#snippet backdrop()}
	{#key media.backdropPath}
		<img
			src={tmdbImageUrl('w1280', media.backdropPath ?? '')}
			alt=""
			width="1280"
			height="720"
			fetchpriority="high"
			decoding="async"
		/>
	{/key}
{/snippet}

<BackdropHero dense pictures={media.backdropPath ? backdrop : undefined}>
	<div class="content" class:pictured={media.backdropPath}>
		<div class="poster">
			{#if media.posterPath}
				<Image
					src={media.posterPath}
					alt=""
					imgSizes="(max-width: 767px) 104px, (max-width: 975px) 176px, 240px"
					priority
				/>
			{:else}
				<span class="poster-placeholder" aria-hidden="true">
					<i class="ri-film-line"></i>
				</span>
			{/if}
		</div>

		<div class="heading">
			<h1 class="display" class:long={media.title.length > LONG_TITLE} class:long-word={longWord}>
				{media.title}
			</h1>
			{#if meta}
				<p class="meta">{meta}</p>
			{/if}
		</div>

		<div class="verdicts">{@render children()}</div>
	</div>
</BackdropHero>

<style lang="postcss">
	@reference "../../../../app.css";

	.content {
		@apply relative grid max-w-5xl mx-auto px-md;
		grid-template:
			'poster heading' auto
			'verdicts verdicts' auto / auto minmax(0, 1fr);
		gap: 28px 16px;
		padding-block: 1.5rem var(--fade);
		/* The muted ink does not reach 4.5:1 where the scrim is thin. */
		--ink-muted: color-mix(in oklab, var(--ink) 80%, var(--surface));
	}

	/* The picture shows above the title on narrow screens, where text covers the rest. */
	.pictured {
		padding-top: 7.5rem;
	}

	.poster {
		@apply self-end overflow-hidden;
		grid-area: poster;
		width: 6.5rem;
		border-radius: 12px;
		aspect-ratio: 2 / 3;
		background-color: var(--surface-sunken);
		box-shadow: var(--shadow-float);
	}

	.poster :global(img) {
		@apply w-full h-full object-cover;
	}

	.poster-placeholder {
		@apply flex items-center justify-center w-full h-full text-ink-muted text-4xl;
	}

	.heading {
		@apply flex flex-col self-end min-w-0;
		grid-area: heading;
		gap: 6px;
	}

	h1 {
		font-size: 2.25rem;
		line-height: 1.05;
		overflow-wrap: anywhere;
	}

	h1.long {
		font-size: 1.625rem;
		line-height: 1.12;
	}

	@media (max-width: 767px) {
		h1.long-word {
			font-size: 1.625rem;
		}
	}

	@media (max-width: 22rem) {
		h1 {
			font-size: 1.625rem;
		}
	}

	.meta {
		@apply text-ink-muted;
	}

	.verdicts {
		@apply min-w-0;
		grid-area: verdicts;
	}

	@media (min-width: 768px) {
		.content {
			gap: 32px;
		}

		.poster {
			width: 11rem;
		}

		.heading {
			gap: 10px;
		}

		h1 {
			font-size: 3.75rem;
		}

		h1.long {
			font-size: 2.5rem;
		}

		.meta {
			font-size: 1.125rem;
		}
	}

	/* Wide enough for the verdicts beside the poster. */
	@media (min-width: 976px) {
		.content {
			grid-template:
				'poster heading' 1fr
				'poster verdicts' auto / auto minmax(0, 1fr);
			column-gap: 40px;
		}

		.pictured {
			padding-top: 4.5rem;
		}

		.poster {
			width: 15rem;
		}
	}

	/* A short window (a phone on its side, 200% zoom) keeps the ratings on the first screen. */
	@media (max-height: 500px) {
		.poster {
			width: 6.5rem;
		}

		.pictured {
			padding-top: 1.5rem;
		}
	}
</style>
