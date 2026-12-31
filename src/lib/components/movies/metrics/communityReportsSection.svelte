<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import SourceRow from '#lib/components/movies/sections/sourceRow.svelte';
	import Notice from '#lib/components/ui/notice.svelte';
	import CommunityReportCounts from './communityReportCounts.svelte';
	import CommunityReportFlag from './communityReportFlag.svelte';
	import CommunityReportOwn from './communityReportOwn.svelte';
	import { COMMUNITY_REPORT_MIN } from '#lib/media/utils/communityReports.ts';
	import { CommunityReportsState } from '#lib/media/utils/communityReportsState.svelte.js';
	import { session } from '#lib/media/utils/session.svelte.js';
	import { titleHref } from '#lib/media/utils/titleHref.ts';

	interface Props {
		kind: 'movie' | 'tv';
		tmdbId: string;
		/** Tests give the section a fetcher; the pages use the browser's. */
		fetcher?: (input: string, init?: RequestInit) => Promise<Response>;
	}

	let { kind, tmdbId, fetcher }: Props = $props();

	// One section per title: the page keys it on the TMDB id, so these never change.
	// svelte-ignore state_referenced_locally
	const reports = new CommunityReportsState(kind, tmdbId, fetcher);

	onMount(() => {
		// The page is cached for everyone, so the reader's own report comes from the private
		// endpoint once the session says who is reading.
		void session.load();
		void reports.load();
		if (session.likelyUser) void reports.loadViewer();
	});

	$effect(() => {
		if (session.status === 'user') {
			if (untrack(() => reports.viewerPhase) === 'idle') void untrack(() => reports.loadViewer());
		} else if (session.status === 'anon') {
			untrack(() => reports.clearViewer());
		}
	});

	const signInHref = $derived(
		`/auth?next=${encodeURIComponent(`${titleHref(kind, Number(tmdbId)) ?? '/'}#community-reports`)}`
	);

	const total = $derived(reports.counts?.total ?? 0);
	const counts = $derived(reports.counts && 'categories' in reports.counts ? reports.counts : null);
	/**
	 * Whether the report form is open: the "Counts look wrong" link waits, but the flag component
	 * stays mounted so a note already typed in its plate survives.
	 */
	let editing = $state(false);
	const title = $derived(
		reports.phase === 'loading'
			? 'Loading community reports'
			: reports.phase === 'error'
				? 'Community reports not available'
				: total === 0
					? 'No counted community reports yet'
					: `${total} counted community report${total === 1 ? '' : 's'}`
	);
	const canFlag = $derived(
		counts !== null &&
			session.status === 'user' &&
			reports.viewerPhase === 'ready' &&
			!reports.viewer?.mutedUntil
	);
</script>

<SourceRow
	id="community-reports"
	{title}
	source="MIDB readers"
	icon="ri-megaphone-fill"
	hue="var(--ink-muted)"
	late="finding"
	busy={reports.phase === 'loading'}
>
	<div class="reports">
		<div
			class="slot"
			class:slot--reserved={reports.phase === 'loading' || counts !== null}
			data-report-counts
			aria-busy={reports.phase === 'loading'}
		>
			{#if reports.phase === 'error'}
				<Notice tone="error">{reports.errors.load}</Notice>
				<button class="btn btn--ink retry" type="button" onclick={() => reports.load()}>
					Try again
				</button>
			{:else if reports.phase === 'loading'}
				<div class="skeleton" role="status">
					<span class="sr-only">Loading community reports</span>
					{#each { length: 6 } as _, i (i)}
						<div class="skeleton-row"></div>
					{/each}
				</div>
			{:else if counts}
				<CommunityReportCounts {counts} />
			{:else}
				<p class="below">
					Counts show once {COMMUNITY_REPORT_MIN} reports are counted.
				</p>
			{/if}
		</div>

		<CommunityReportOwn state={reports} {signInHref} bind:editing />

		{#if canFlag}
			<CommunityReportFlag state={reports} hideTrigger={editing} />
		{/if}
	</div>
</SourceRow>

<style lang="postcss">
	@reference "../../../../app.css";

	/*
	 * The usual height of the counts (communityReportCounts.svelte): five category rows and the
	 * framing row with a 1px hairline between them, each a name over its wrapped figures on phones,
	 * the two side by side from 40rem and on one line from 61rem. The skeleton draws those rows, so
	 * the counts replace it with little or no movement below. A title with too few reports for
	 * counts reserves nothing.
	 */
	.reports {
		@apply flex flex-col;
		gap: var(--spacing-md);
		--report-row: 5.625rem;
	}

	@media (min-width: 40rem) {
		.reports {
			--report-row: 4rem;
		}
	}

	@media (min-width: 61rem) {
		.reports {
			--report-row: 2.5rem;
		}
	}

	.slot {
		@apply flex flex-col;
		gap: var(--spacing-sm);
	}

	.slot--reserved {
		min-height: calc(6 * var(--report-row) + 5px);
	}

	.below {
		@apply text-ink-muted;
	}

	.retry {
		@apply self-start;
	}

	.skeleton {
		@apply flex flex-col;
	}

	.skeleton-row {
		@apply flex items-center;
		height: var(--report-row);
		animation: pulse 1.6s ease-in-out infinite;
	}

	.skeleton-row + .skeleton-row {
		border-top: 1px solid var(--border);
		height: calc(var(--report-row) + 1px);
	}

	.skeleton-row::before {
		content: '';
		width: 40%;
		height: 0.75rem;
		background-color: var(--surface-sunken);
	}

	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skeleton-row {
			animation: none;
		}
	}
</style>
