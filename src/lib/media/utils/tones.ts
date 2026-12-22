import type { CommentStatus } from '#lib/media/types/comments.ts';
import type { ContentReportStatus } from '#lib/media/utils/communityReports.ts';
import type { UmFlagKey } from './metrics';
import {
	SAFETY_CAUTION_FLAGS,
	SAFETY_HARMFUL_FLAGS,
	type SafetyTier,
	type VerdictTone
} from './verdict';

/** Badge tones: violet (`pos` and `brand`), copper (`mid`), raspberry (`neg`), grey (`neutral`). */
export type BadgeTone = 'pos' | 'mid' | 'neg' | 'neutral' | 'brand';

/** A verdict's tone as a badge's. */
export function verdictBadgeTone(tone: VerdictTone): BadgeTone {
	if (tone === 'success') return 'pos';
	if (tone === 'warn') return 'mid';
	if (tone === 'danger') return 'neg';
	return 'neutral';
}

/** Mirrors the representation verdict's Bechdel signal: 3/3 → 2, 2/3 → 1, lower → 0. */
export function bechdelTone(rating: number): BadgeTone {
	return rating === 3 ? 'pos' : rating === 2 ? 'mid' : 'neg';
}

/** A safety tier from the Unconsenting Media flags alone; null without an entry. */
export function safetyTierTone(tier: SafetyTier | null): BadgeTone {
	if (tier === 'harmful') return 'neg';
	if (tier === 'caution') return 'mid';
	if (tier === 'safe') return 'pos';
	return 'neutral';
}

/** The UM-only safety tier of an entry, as a tone: harmful flag → raspberry, caution → copper. */
export function umTone(entry: Record<UmFlagKey, boolean> | null): BadgeTone {
	if (!entry) return 'neutral';
	if (SAFETY_HARMFUL_FLAGS.some((k) => entry[k])) return 'neg';
	if (SAFETY_CAUTION_FLAGS.some((k) => entry[k])) return 'mid';
	return 'pos';
}

/** Mirrors the representation verdict's share thresholds: 70% or more → 2, 40% → 1. */
export function shareTone(share: number | null): BadgeTone {
	if (share === null) return 'neutral';
	return share >= 0.7 ? 'pos' : share >= 0.4 ? 'mid' : 'neg';
}

/** A comment's status as its author sees it: awaiting review copper, rejected or hidden raspberry. */
export function commentStatusTone(status: CommentStatus): BadgeTone {
	if (status === 'pending') return 'mid';
	if (status === 'rejected' || status === 'hidden') return 'neg';
	if (status === 'published') return 'pos';
	return 'neutral';
}

/** The classifier's severity (1 to 3) of a comment: grey for the lowest, copper, then raspberry. */
export function severityTone(severity: number): BadgeTone {
	return severity >= 3 ? 'neg' : severity === 2 ? 'mid' : 'neutral';
}

/** A community report's status: counted green, held copper, rejected neutral. */
export function reportStatusTone(status: ContentReportStatus): BadgeTone {
	if (status === 'counted') return 'pos';
	if (status === 'held') return 'mid';
	return 'neutral';
}
