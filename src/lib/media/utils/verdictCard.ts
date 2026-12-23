import type { DddResult } from '#lib/media/types/ddd.ts';
import type { DddState } from './dddStatus';
import type { UmFlagKey } from './metrics';
import {
	CONCERNS_BY_SEVERITY,
	hasSexualViolenceWarning,
	hasTiedSexualViolenceVote,
	type RepVerdict,
	type SafetyVerdict,
	type VerdictTone
} from './verdict';

/** One line of a verdict card. A `neutral` line says what is missing, checked or still loading. */
export interface VerdictReason {
	label: string;
	tone: VerdictTone;
	/** A figure at the row's end ("18%"). */
	value?: string;
	/** Does the Dog Die's answer can replace the line, so the card reserves its height. */
	late?: boolean;
}

/** A verdict as the title page's card shows it: the rating and the reasons for it. */
export interface VerdictCardView {
	axis: string;
	label: string;
	tone: VerdictTone;
	/** A source is still loading. */
	busy: boolean;
	reasons: VerdictReason[];
	/** Concerns the card leaves to the Unconsenting Media row. */
	more: number;
	/** The last line: what the other source says, or what is missing. */
	last: VerdictReason | null;
}

export interface SafetyCardInput {
	verdict: SafetyVerdict;
	umData: Record<UmFlagKey, boolean> | null;
	/** Several entries match and the reader has not picked one. */
	umUnpicked: boolean;
	/** The result the verdict was scored on (the episode selection's warnings on a series). */
	ddd: DddResult | null;
	/** Every warning on the title, whatever the selection. */
	allDdd: DddResult | null;
	dddState: DddState;
	/** The season or episode the rating covers ("season 1"), or null for the whole title. */
	scope: string | null;
}

/** A card lists every concern up to this many; past it, the last line is a link to the rest. */
const MAX_CONCERNS = 4;

const DDD_NOTE: Record<Exclude<DddState, 'warnings'>, string> = {
	loading: 'Waiting for Does the Dog Die.',
	byEpisode: 'Does the Dog Die warns by episode.',
	none: 'No warnings on Does the Dog Die.',
	noneSelected: 'No warnings for this selection.',
	missing: 'No data from Does the Dog Die.'
};

const note = (label: string): VerdictReason => ({ label, tone: 'neutral' });

/**
 * The content safety card. Does the Dog Die answers after the first paint, so the number of lines
 * depends on Unconsenting Media alone: its concerns and one line for Does the Dog Die, or two
 * lines without a concern. The lines the answer can change are marked `late`.
 */
export function safetyCard(input: SafetyCardInput): VerdictCardView {
	const { verdict, umData, umUnpicked, ddd, allDdd, dddState, scope } = input;
	const concerns = umData ? CONCERNS_BY_SEVERITY.filter((c) => umData[c.key]) : [];
	const shown = concerns.length > MAX_CONCERNS ? concerns.slice(0, MAX_CONCERNS - 1) : concerns;
	const warned = hasSexualViolenceWarning(ddd);
	// The rating leaves these out (`filterTagsByEpisode`), so the card says they exist.
	const warnedElsewhere = !warned && hasSexualViolenceWarning(allDdd);

	const warning: VerdictReason = { label: 'Does the Dog Die: sexual violence', tone: 'danger' };
	const checked = hasTiedSexualViolenceVote(allDdd)
		? 'Sexual violence: tied votes'
		: 'Does the Dog Die: no sexual violence';
	const dddNote: VerdictReason = warnedElsewhere
		? { label: `Sexual violence in ${scope ? 'another' : 'an'} episode`, tone: 'warn' }
		: note(dddState === 'warnings' ? checked : DDD_NOTE[dddState]);
	const umNote = note(
		umData
			? 'No concerns on Unconsenting Media.'
			: umUnpicked
				? 'Unconsenting Media entry not picked.'
				: 'No data from Unconsenting Media.'
	);

	let reasons: VerdictReason[];
	let last: VerdictReason;
	if (concerns.length > 0) {
		reasons = shown.map(({ short, tone }) => ({ label: short, tone }));
		last = warned ? warning : dddNote;
	} else if (warned) {
		reasons = [warning];
		last = umNote;
	} else if (verdict.pending || verdict.tier === 'unknown' || warnedElsewhere) {
		reasons = [umNote];
		last = dddNote;
	} else {
		reasons = [{ label: 'No sexual violence flagged', tone: 'success' }];
		last = umData ? dddNote : umNote;
	}

	// Without a concern the rating can still turn harmful, so it waits for both sources.
	const checking = verdict.pending && concerns.length === 0;
	return {
		axis: scope ? `Content safety, ${scope}` : 'Content safety',
		label: checking ? 'Checking' : verdict.label,
		tone: checking ? 'neutral' : verdict.tone,
		busy: verdict.pending,
		reasons: concerns.length > 0 ? reasons : reasons.map((r) => ({ ...r, late: true })),
		more: concerns.length - shown.length,
		last: { ...last, late: true }
	};
}

/** The representation card: every signal with its figure, then what is missing. */
export function representationCard(verdict: RepVerdict): VerdictCardView {
	const { signals, signalsPresent, signalsTotal } = verdict;
	let last: VerdictReason | null = null;
	if (signalsPresent === 0) last = note('No cast or crew gender on TMDB.');
	else if (signalsPresent < signalsTotal)
		last = note(`Based on ${signalsPresent} of ${signalsTotal} signals.`);
	return {
		axis: 'Representation of women',
		label: verdict.label,
		tone: verdict.tone,
		busy: false,
		reasons: signals.map(({ label, detail, tone }) => ({ label, value: detail, tone })),
		more: 0,
		last
	};
}
