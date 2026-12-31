<script lang="ts">
	import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';
	import Disclosure from '#lib/components/movies/sections/disclosure.svelte';
	import GenderBar from './genderBar.svelte';
	import GenderDistribution from './genderDistribution.svelte';
	import CastRepresentation from './castRepresentation.svelte';
	import CrewRepresentation from './crewRepresentation.svelte';
	import type { MediaDetail } from '#lib/media/types/media.ts';

	interface Props {
		media: MediaDetail;
	}

	let { media }: Props = $props();

	/** The same on every state of the row. */
	const row = { id: 'gender', source: 'TMDB', icon: 'ri-group-fill', hue: 'var(--src-tmdb)' };

	const bars = $derived(
		[
			{ label: 'Cast', breakdown: media.cast },
			{ label: 'Crew', breakdown: media.crew }
		].filter((bar) => bar.breakdown.total > 0)
	);
</script>

{#snippet preview()}
	<span class="bars">
		{#each bars as bar (bar.label)}
			<span class="bar-row">
				<span class="label">{bar.label}</span>
				<GenderBar label={bar.label} breakdown={bar.breakdown} slim />
			</span>
		{/each}
	</span>
{/snippet}

{#if media.cast.total === 0 && media.crew.total === 0}
	<SourceRow {...row} title="No cast or crew data" />
{:else}
	<SourceRow
		{...row}
		title="Cast and crew by gender"
		{preview}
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

	.bars {
		@apply flex flex-col gap-xs;
	}

	.bar-row {
		@apply grid items-center;
		grid-template-columns: 2.25rem minmax(0, 1fr);
		gap: 12px;
	}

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
