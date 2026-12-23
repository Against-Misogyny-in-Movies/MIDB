<script lang="ts">
	import type { PageData } from './$types';
	import TitlePage from '#lib/components/movies/titlePage.svelte';
	import DddEpisodeSelector from '#lib/components/movies/metrics/dddEpisodeSelector.svelte';
	import { TitleView } from '#lib/media/utils/titleView.svelte.js';

	let { data }: { data: PageData } = $props();
	const view = new TitleView(() => data, 'tv');
	const episodes = view.episodes!;
	const seasons = $derived(view.media.seasons);
</script>

<TitlePage {view} umUpdatedAt={data.syncedAt.um}>
	{#snippet episodeSelector()}
		{#if view.ddd?.isSeries && seasons.length > 0}
			<DddEpisodeSelector
				{seasons}
				tags={view.ddd.tags}
				selectedSeason={episodes.season}
				selectedEpisode={episodes.episode}
				onchange={(season: number | null, episode: number | null) =>
					episodes.select(season, episode)}
			/>
		{/if}
	{/snippet}
</TitlePage>
