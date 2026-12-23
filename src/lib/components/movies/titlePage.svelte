<script lang="ts">
	import type { Snippet } from 'svelte';
	import CommentsSection from '#lib/components/comments/commentsSection.svelte';
	import type { TitleView } from '#lib/media/utils/titleView.svelte.js';
	import AboutTitle from './facts/aboutTitle.svelte';
	import CastAndCrew from './facts/castAndCrew.svelte';
	import DetailHeader from './facts/detailHeader.svelte';
	import VerdictPanel from './facts/verdictPanel.svelte';
	import CommunityReportsSection from './metrics/communityReportsSection.svelte';
	import DddMetricSection from './metrics/dddMetricSection.svelte';
	import UmMetricSection from './metrics/umMetricSection.svelte';

	interface Props {
		view: TitleView<'movie'> | TitleView<'tv'>;
		/** A film's length in minutes. */
		runtime?: number;
		/** ISO time of the last Unconsenting Media sync, or null when none is recorded. */
		umUpdatedAt?: string | null;
		/** The Bechdel Test row; films only. */
		bechdel?: Snippet;
		/** The season and episode pickers for the warnings; series only. */
		episodeSelector?: Snippet;
	}

	let { view, runtime, umUpdatedAt, bechdel, episodeSelector }: Props = $props();

	const media = $derived(view.media);
</script>

<svelte:head>
	<title>{media.title} · MIDB</title>
</svelte:head>

<!-- The answer, the sources behind it, then the title itself: DESIGN.md, Pages. -->
<article class="title-page">
	<div class="answer">
		<DetailHeader {media} {runtime} />
		<VerdictPanel safety={view.cards.safety} representation={view.cards.representation} />
	</div>

	<!-- Keyed, so a row opened on one title is closed on the next. -->
	{#key media.tmdbId}
		<section class="sources" aria-labelledby="sources-title">
			<div class="sources-head">
				<h2 id="sources-title" class="display section-title">Sources</h2>
				<a class="link" href="/resources">Methodology</a>
			</div>
			<div class="card">
				<UmMetricSection
					umData={view.umData}
					umCandidates={view.umCandidates}
					umFlagCount={view.flagCount}
					hasUmCandidates={view.hasUmCandidates}
					updatedAt={umUpdatedAt}
					onselect={(c) => view.selectUm(c)}
				/>
				<DddMetricSection
					ddd={view.ddd}
					visibleTags={view.visibleTags}
					status={view.dddStatus}
					selector={episodeSelector}
				/>
				{@render bechdel?.()}
				<CastAndCrew {media} />
				<CommunityReportsSection kind={view.kind} tmdbId={media.tmdbId} />
			</div>
		</section>

		<AboutTitle kind={view.kind} overview={media.overview} facts={view.facts} />

		<CommentsSection kind={view.kind} tmdbId={media.tmdbId} />
	{/key}
</article>

<style lang="postcss">
	@reference "../../../app.css";

	.title-page {
		@apply flex flex-col;
		gap: 40px;
		padding-top: 20px;
	}

	.answer {
		@apply flex flex-col;
		gap: 20px;
	}

	.sources {
		@apply flex flex-col;
		gap: 12px;
	}

	.sources-head {
		@apply flex items-baseline justify-between gap-md;
	}

	@media (pointer: coarse) {
		.sources-head a {
			@apply inline-block;
			padding-block: 10px;
			margin-block: -10px;
		}
	}

	@media (min-width: 768px) {
		.title-page {
			gap: var(--spacing-xl);
			padding-top: 40px;
		}

		.answer {
			gap: var(--spacing-lg);
		}
	}
</style>
