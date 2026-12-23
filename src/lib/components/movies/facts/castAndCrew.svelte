<script lang="ts">
	import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';
	import Disclosure from '#lib/components/movies/sections/disclosure.svelte';
	import GenderDistribution from './genderDistribution.svelte';
	import CastRepresentation from './castRepresentation.svelte';
	import CrewRepresentation from './crewRepresentation.svelte';
	import type { MediaDetail } from '#lib/media/types/media.ts';

	interface Props {
		media: MediaDetail;
	}

	let { media }: Props = $props();
</script>

{#if media.cast.total === 0 && media.crew.total === 0}
	<SourceRow id="gender" title="No cast or crew data" source="TMDB" />
{:else}
	<SourceRow
		id="gender"
		title="Cast and crew by gender"
		source="TMDB"
		sourceLabel="TMDB"
		sourceHref="https://www.themoviedb.org"
	>
		<div class="group">
			<h4>Cast</h4>
			<GenderDistribution label="Cast" breakdown={media.cast} />
			{#if media.castMembers.length > 0}
				<Disclosure label="cast by billing order">
					<CastRepresentation castMembers={media.castMembers} />
				</Disclosure>
			{/if}
		</div>

		<div class="group">
			<h4>Crew</h4>
			<GenderDistribution label="Crew" breakdown={media.crew} />
			{#if media.crewDepartments.length > 0}
				<Disclosure label="crew by department">
					<CrewRepresentation crewDepartments={media.crewDepartments} />
				</Disclosure>
			{/if}
		</div>
	</SourceRow>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	.group {
		@apply flex flex-col gap-sm;
	}

	.group + .group {
		margin-top: var(--spacing-md);
	}

	h4 {
		@apply font-semibold text-ink;
	}
</style>
