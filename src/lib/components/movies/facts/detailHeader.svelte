<script lang="ts">
	import Image from '#lib/components/movies/media/image.svelte';
	import type { MediaDetail } from '#lib/media/types/media.ts';
	import { formatRuntime } from '#lib/media/utils/format.ts';

	interface Props {
		media: MediaDetail;
		/** A film's length in minutes; 0 or absent shows none. */
		runtime?: number;
	}

	let { media, runtime = 0 }: Props = $props();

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

<header class="detail-header">
	<div class="poster">
		{#if media.posterPath}
			<Image src={media.posterPath} alt="" imgSizes="(max-width: 767px) 64px, 96px" priority />
		{:else}
			<span class="poster-placeholder" aria-hidden="true">
				<i class="ri-film-line"></i>
			</span>
		{/if}
	</div>

	<div class="heading">
		<h1 class="display">{media.title}</h1>
		{#if meta}
			<p class="meta">{meta}</p>
		{/if}
	</div>
</header>

<style lang="postcss">
	@reference "../../../../app.css";

	.detail-header {
		@apply flex items-center;
		gap: 16px;
	}

	.poster {
		@apply shrink-0 overflow-hidden;
		width: 4rem;
		border-radius: 8px;
		aspect-ratio: 2 / 3;
		background-color: var(--surface-sunken);
	}

	.poster :global(img) {
		@apply w-full h-full object-cover;
	}

	.poster-placeholder {
		@apply flex items-center justify-center w-full h-full text-ink-muted text-2xl;
	}

	.heading {
		@apply flex flex-col gap-xs min-w-0;
	}

	/* The verdict's size, so the title does not outrank the answer. */
	h1 {
		font-size: 1.5rem;
		line-height: 1.12;
		overflow-wrap: anywhere;
	}

	.meta {
		@apply text-ink-muted;
	}

	@media (min-width: 768px) {
		.detail-header {
			gap: 24px;
		}

		.poster {
			width: 6rem;
			border-radius: 12px;
		}

		h1 {
			font-size: 1.75rem;
		}
	}
</style>
