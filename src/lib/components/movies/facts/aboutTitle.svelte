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
		@apply flex flex-col;
		gap: 20px;
		padding: 24px;
		border-radius: 12px;
		background-color: var(--brand-wash);
	}

	.overview {
		max-width: 62ch;
		font-size: 1.0625rem;
	}

	@media (min-width: 768px) {
		section {
			padding: 40px;
		}

		.overview {
			font-size: 1.25rem;
		}
	}
</style>
