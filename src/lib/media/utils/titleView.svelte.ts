import type { Movie } from '#lib/media/types/movie.ts';
import type { Series } from '#lib/media/types/series.ts';
import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';
import type { UmEntry } from '#lib/media/types/um.ts';
import { umFlagCount } from './metrics';
import { settledUmEntry } from './umEntry';
import {
	scoreRepresentation,
	scoreSafety,
	type BechdelLike,
	type RepVerdict,
	type SafetyVerdict
} from './verdict';
import { dddStatus, type DddStatus } from './dddStatus';
import { representationCard, safetyCard, type VerdictCardView } from './verdictCard';
import { letterboxdFact, movieFacts, seriesFacts, type Fact } from './titleFacts';
import { createTitleSourcesRequest } from './titleSources';
import { createDddState } from './dddStream.svelte.js';
import { createLetterboxdState } from './letterboxdStream.svelte.js';
import { EpisodeFilter } from './episodeFilter.svelte.js';

/** What a detail page's load returns (see `loadTitle`), as the client sees it. */
export interface TitleViewData<M extends Movie | Series> {
	media: M;
	bechdel: BechdelLike | null;
	umEntry: UmEntry | null;
	umCandidates?: UmEntry[];
	/** Film pages only (see `loadTitle`). */
	letterboxdEnabled?: boolean;
}

type Media<K extends 'movie' | 'tv'> = K extends 'movie' ? Movie : Series;

/**
 * Client page state shared by the movie and TV detail pages, all derived from the load data:
 * the UM entry to show (seeded, auto-picked or user-picked), the DDD result and Letterboxd rating
 * (fetched from the sources endpoint after mount) and the two verdicts. Construct it once in the
 * page script (the source streams need component context).
 */
export class TitleView<K extends 'movie' | 'tv'> {
	readonly kind: K;
	readonly isSeries: boolean;
	/** Season/episode selection; TV only. */
	readonly episodes: EpisodeFilter | null;

	media: Media<K>;
	umCandidates: UmEntry[];
	/** The user's pick among several candidates; writable, reset when the title changes. */
	selectedUm: UmEntry | null;
	/** Seeded binding wins, then a lone candidate, then the user's pick. */
	umData: UmEntry | null;
	hasUmCandidates: boolean;
	flagCount: number;
	/** Null while the DDD lookup is still loading. */
	ddd: DddResult | null;
	/** Tags for the current selection: all tags on movies, the episode filter's on TV. */
	visibleTags: TriggerTag[];
	dddStatus: DddStatus;
	safety: SafetyVerdict;
	representation: RepVerdict;
	/** The two verdicts as their cards show them. */
	cards: { safety: VerdictCardView; representation: VerdictCardView };
	/** The About section's facts, with the Letterboxd rating on a film when its keys are set. */
	facts: Fact[];

	constructor(data: () => TitleViewData<Media<K>>, kind: K) {
		this.kind = kind;
		this.isSeries = kind === 'tv';
		const isSeries = this.isSeries;

		this.media = $derived(data().media);
		this.umCandidates = $derived(data().umCandidates ?? []);
		this.selectedUm = $derived.by((): UmEntry | null => {
			void this.media.id; // track
			return null;
		});
		this.umData = $derived(settledUmEntry(data().umEntry, this.umCandidates) ?? this.selectedUm);
		this.hasUmCandidates = $derived(this.umData === null && this.umCandidates.length > 1);
		this.flagCount = $derived(umFlagCount(this.umData));

		const sources = createTitleSourcesRequest(() => ({ kind, tmdbId: this.media.tmdbId }));
		const stream = createDddState(() => sources().then((s) => s.ddd), isSeries);
		this.ddd = $derived(stream.current);
		const letterboxd = createLetterboxdState(() => sources().then((s) => s.letterboxd));
		const episodes = isSeries
			? new EpisodeFilter(
					() => this.ddd,
					() => this.media.id
				)
			: null;
		this.episodes = episodes;
		this.visibleTags = $derived(episodes ? episodes.visibleTags : (this.ddd?.tags ?? []));

		this.dddStatus = $derived(
			dddStatus(this.ddd, this.visibleTags.length, episodes ? episodes.season !== null : false)
		);

		const scoredDdd = $derived(
			episodes && this.ddd ? { ...this.ddd, tags: this.visibleTags } : this.ddd
		);
		this.safety = $derived(scoreSafety(this.umData, scoredDdd));
		this.representation = $derived(
			scoreRepresentation({
				cast: this.media.cast,
				crew: this.media.crew,
				castMembers: this.media.castMembers,
				crewDepartments: this.media.crewDepartments,
				bechdel: isSeries ? null : data().bechdel,
				isSeries
			})
		);
		this.cards = $derived({
			safety: safetyCard({
				verdict: this.safety,
				umData: this.umData,
				umUnpicked: this.hasUmCandidates,
				ddd: scoredDdd,
				allDdd: this.ddd,
				dddState: this.dddStatus.state,
				scope: episodes?.scope ?? null
			}),
			representation: representationCard(this.representation)
		});
		this.facts = $derived.by(() => {
			if (isSeries) return seriesFacts(this.media as Series);
			const facts = movieFacts(this.media as Movie);
			return data().letterboxdEnabled ? [...facts, letterboxdFact(letterboxd.current)] : facts;
		});
	}

	selectUm(entry: UmEntry) {
		this.selectedUm = entry;
	}
}
