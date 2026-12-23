<script lang="ts">
	import type { PageData } from './$types';
	import TitlePage from '#lib/components/movies/titlePage.svelte';
	import BechdelSection from '#lib/components/movies/metrics/bechdelSection.svelte';
	import { TitleView } from '#lib/media/utils/titleView.svelte.js';

	let { data }: { data: PageData } = $props();
	const view = new TitleView(() => data, 'movie');
</script>

<TitlePage {view} runtime={view.media.runtime} umUpdatedAt={data.syncedAt.um}>
	{#snippet bechdel()}
		<BechdelSection bechdel={data.bechdel} updatedAt={data.syncedAt.bechdel_sweep} />
	{/snippet}
</TitlePage>
