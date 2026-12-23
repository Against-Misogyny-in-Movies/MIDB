<script lang="ts">
	import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';
	import Disclosure from '#lib/components/movies/sections/disclosure.svelte';
	import StatusRow from './statusRow.svelte';
	import UmCandidates from './umCandidates.svelte';
	import { focusAfterUpdate } from '#lib/media/utils/focus.ts';
	import { NO_RAPE_LABEL } from '#lib/media/utils/metrics.ts';
	import { CONCERNS_BY_SEVERITY } from '#lib/media/utils/verdict.ts';
	import type { UmEntry } from '#lib/media/types/um.ts';

	interface Props {
		umData: UmEntry | null;
		umCandidates: UmEntry[];
		umFlagCount: number;
		hasUmCandidates: boolean;
		/** ISO time of the last Unconsenting Media sync, or null when none is recorded. */
		updatedAt?: string | null;
		onselect: (candidate: UmEntry) => void;
	}

	let {
		umData,
		umCandidates,
		umFlagCount,
		hasUmCandidates,
		updatedAt = null,
		onselect
	}: Props = $props();

	/** The reader picked an entry here, so its row opens on the flags they asked for. */
	let picked = $state(false);

	function pick(candidate: UmEntry) {
		picked = true;
		onselect(candidate);
		// The picker is gone, so the focus goes to the row that now shows the entry.
		void focusAfterUpdate(() => document.querySelector<HTMLElement>('#unconsenting summary'));
	}

	const title = $derived(
		umFlagCount === 0
			? 'No sexual violence concerns'
			: `${umFlagCount} sexual violence concern${umFlagCount === 1 ? '' : 's'}`
	);
	const raised = $derived(CONCERNS_BY_SEVERITY.filter((c) => umData?.[c.key]));
	const notFlagged = $derived(
		CONCERNS_BY_SEVERITY.filter((c) => !umData?.[c.key])
			.map((c) => c.label.toLowerCase())
			.join(', ')
	);
</script>

{#if umData}
	<SourceRow
		id="unconsenting"
		{title}
		source="Unconsenting Media"
		sourceLabel="UnconsentingMedia.org"
		sourceHref="https://www.unconsentingmedia.org/items/{umData.umId}"
		{updatedAt}
		open={picked}
	>
		{#if raised.length > 0 || umData.noRape}
			<ul class="flags">
				{#each raised as concern (concern.key)}
					<StatusRow tone={concern.tone} label={concern.label} />
				{/each}
				{#if umData.noRape}
					<StatusRow tone="success" label={NO_RAPE_LABEL} />
				{/if}
			</ul>
		{/if}
		{#if notFlagged}
			<p class="muted">Not flagged: {notFlagged}.</p>
		{/if}
		{#if umData.comment}
			{#key umData.umId}
				<Disclosure label="scene notes (may describe sexual violence)" hideLabel="scene notes">
					<p class="muted notes">{umData.comment}</p>
				</Disclosure>
			{/key}
		{/if}
	</SourceRow>
{:else if hasUmCandidates}
	<!-- Open: the verdict above waits for the reader's pick. -->
	<SourceRow
		id="unconsenting"
		title="{umCandidates.length} possible matches"
		source="Unconsenting Media"
		open
	>
		<UmCandidates candidates={umCandidates} onselect={pick} />
	</SourceRow>
{:else}
	<SourceRow
		id="unconsenting"
		title="No data on sexual violence concerns"
		source="Unconsenting Media"
	/>
{/if}

<style lang="postcss">
	@reference "../../../../app.css";

	.flags {
		@apply flex flex-col gap-sm list-none m-0 p-0;
	}

	.muted {
		@apply text-ink-muted;
		max-width: 65ch;
	}

	.notes {
		white-space: pre-wrap;
	}
</style>
