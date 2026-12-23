<script lang="ts">
	import FactList from './factList.svelte';
	import type { Fact } from '#lib/media/utils/titleFacts.ts';

	interface Props {
		kind: 'movie' | 'tv';
		overview: string;
		facts: Fact[];
	}

	let { kind, overview, facts }: Props = $props();
</script>

{#if overview || facts.length > 0}
	<section aria-labelledby="about-title">
		<h2 id="about-title" class="display section-title">
			About the {kind === 'movie' ? 'film' : 'series'}
		</h2>
		{#if overview}
			<p class="overview">{overview}</p>
		{/if}
		{#if facts.length > 0}
			<FactList {facts} />
		{/if}
	</section>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	section {
		@apply flex flex-col gap-md;
	}

	.overview {
		@apply text-ink-muted;
		max-width: 65ch;
	}
</style>
