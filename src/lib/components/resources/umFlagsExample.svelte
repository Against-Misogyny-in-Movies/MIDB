<script lang="ts">
	import StatusRow from '#lib/components/movies/metrics/statusRow.svelte';
	import { NO_RAPE_LABEL } from '#lib/media/utils/metrics.ts';
	import { CONCERNS_BY_SEVERITY } from '#lib/media/utils/verdict.ts';
</script>

<!-- The rows of umMetricSection.svelte, so the explainer matches the title page. -->
<figure class="example">
	<figcaption>Each flag as it appears when present:</figcaption>
	<ul>
		{#each CONCERNS_BY_SEVERITY as concern (concern.key)}
			<StatusRow tone={concern.tone} label={concern.label} />
		{/each}
		<StatusRow tone="success" label={NO_RAPE_LABEL} />
	</ul>
</figure>

<style lang="postcss">
	@reference "../../../app.css";

	.example {
		@apply flex flex-col gap-sm m-0 p-md;
		border-radius: 12px;
		background-color: var(--brand-wash);
	}

	figcaption {
		@apply text-ink-muted;
	}

	ul {
		@apply grid list-none m-0 p-0 text-ink;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--spacing-sm) var(--spacing-lg);
	}
</style>
