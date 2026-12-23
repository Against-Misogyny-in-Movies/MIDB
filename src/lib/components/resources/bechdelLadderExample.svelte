<script lang="ts">
	import StatusRow from '#lib/components/movies/metrics/statusRow.svelte';
	import { BECHDEL_TIERS } from '#lib/media/utils/metrics.ts';

	// The three cumulative criteria (levels 0–2); the fourth tier is the "passes" outcome.
	const criteria = BECHDEL_TIERS.slice(0, 3);
</script>

<figure class="example" aria-label="Bechdel Test steps">
	<ol>
		{#each criteria as criterion (criterion.level)}
			<StatusRow tone="brand" label={criterion.label} />
		{/each}
	</ol>
</figure>

<style lang="postcss">
	@reference "../../../app.css";

	.example {
		@apply m-0 p-md;
		border-radius: 12px;
		background-color: var(--brand-wash);
	}

	ol {
		@apply flex flex-col gap-sm list-none m-0 p-0 text-ink;
	}
</style>
