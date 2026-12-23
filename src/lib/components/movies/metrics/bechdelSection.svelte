<script lang="ts">
	import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';
	import StatusRow from './statusRow.svelte';
	import { BECHDEL_TIERS } from '#lib/media/utils/metrics.ts';

	interface Props {
		bechdel: { rating: number; bechdelId: number } | null;
		/** ISO time of the last Bechdel Test sync, or null when none is recorded. */
		updatedAt?: string | null;
	}

	let { bechdel, updatedAt = null }: Props = $props();

	const CRITERIA = BECHDEL_TIERS.slice(0, 3);
</script>

{#if bechdel}
	<SourceRow
		id="bechdel"
		title={bechdel.rating === 3
			? BECHDEL_TIERS[3].label
			: `Scores ${bechdel.rating} of 3 on the Bechdel Test`}
		source="BechdelTest.com"
		sourceLabel="BechdelTest.com"
		sourceHref="https://bechdeltest.com/view/{bechdel.bechdelId}"
		{updatedAt}
	>
		<ol class="criteria">
			{#each CRITERIA as criterion, i (criterion.level)}
				{@const met = i < bechdel.rating}
				<StatusRow
					tone={met ? 'brand' : 'off'}
					label={criterion.label}
					said={met ? 'met' : 'not met'}
				/>
			{/each}
		</ol>
	</SourceRow>
{:else}
	<SourceRow id="bechdel" title="No Bechdel Test rating" source="BechdelTest.com" />
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	.criteria {
		@apply flex flex-col gap-sm list-none m-0 p-0;
	}
</style>
