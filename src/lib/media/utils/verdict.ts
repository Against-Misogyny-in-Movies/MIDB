import type { GenderBreakdown, CastMember, CrewDepartment } from '#lib/media/types/media.ts';
import type { DddResult, TriggerTag } from '#lib/media/types/ddd.ts';
import { UM_FLAGS, type UmFlagKey } from './metrics';
import { PRIORITY_DEPARTMENTS } from './departments';

export type VerdictTone = 'success' | 'warn' | 'danger' | 'neutral';
export type SafetyTier = 'safe' | 'caution' | 'harmful' | 'unknown';
export type RepTier = 'strong' | 'mixed' | 'poor' | 'unknown';

export interface VerdictSignal {
	label: string;
	detail: string;
	tone: VerdictTone;
}

export interface AxisVerdict<Tier extends string> {
	axis: 'safety' | 'representation';
	tier: Tier;
	label: string;
	tone: VerdictTone;
}

export interface SafetyVerdict extends AxisVerdict<SafetyTier> {
	axis: 'safety';
	/** Does the Dog Die has not answered yet, so the tier can still rise. */
	pending: boolean;
}

export interface RepVerdict extends AxisVerdict<RepTier> {
	axis: 'representation';
	signals: VerdictSignal[];
	signalsPresent: number;
	signalsTotal: number;
}

export interface BechdelLike {
	rating: number;
}

/** What the landing and `/resources` say about a tier. */
export interface TierMeta {
	label: string;
	summary: string;
	tone: VerdictTone;
}

/** The rated safety tiers, best first. */
export const SAFETY_META: Record<Exclude<SafetyTier, 'unknown'>, TierMeta> = {
	safe: {
		label: 'Safer to watch',
		summary: 'No sexual violence flagged.',
		tone: 'success'
	},
	caution: {
		label: 'Watch with caution',
		summary: 'Sexual harassment, adult–teen sexual content, or rape mentioned.',
		tone: 'warn'
	},
	harmful: {
		label: 'Harmful content',
		summary: 'Rape, sexual assault, sexual abuse or incest flagged, on or off screen.',
		tone: 'danger'
	}
};

/** The rated representation tiers, best first. */
export const REP_META: Record<Exclude<RepTier, 'unknown'>, TierMeta> = {
	strong: {
		label: 'Strong representation',
		summary: 'Women well represented in cast and crew.',
		tone: 'success'
	},
	mixed: {
		label: 'Mixed representation',
		summary: 'Women moderately represented overall.',
		tone: 'warn'
	},
	poor: {
		label: 'Poor representation',
		summary: 'Women poorly represented in cast, crew or story.',
		tone: 'danger'
	}
};

function subTone(score: number | null): VerdictTone {
	if (score === 2) return 'success';
	if (score === 1) return 'warn';
	if (score === 0) return 'danger';
	return 'neutral';
}

export const SAFETY_HARMFUL_FLAGS: UmFlagKey[] = [
	'rapeOnScreen',
	'rapeOffScrn',
	'attemptedRape',
	'childSexAbuse',
	'incest'
];

export const SAFETY_CAUTION_FLAGS: UmFlagKey[] = ['sexHarOnScrn', 'sexAdultTeen', 'rapeMenDisImp'];

/** A concern an Unconsenting Media entry raises. */
export interface Concern {
	key: UmFlagKey;
	label: string;
	/** The label on a verdict card, where a reason is one line on a phone. */
	short: string;
	/** `danger` for a flag that makes the verdict harmful, `warn` for one that asks for caution. */
	tone: 'danger' | 'warn';
}

const SHORT_LABELS: Partial<Record<UmFlagKey, string>> = {
	rapeMenDisImp: 'Rape mentioned or implied',
	sexAdultTeen: 'Adult–teen sexual content'
};

/** Every concern flag, the most severe first: the order the title page lists them in. */
export const CONCERNS_BY_SEVERITY: readonly Concern[] = [
	...SAFETY_HARMFUL_FLAGS.map((key) => ({ key, tone: 'danger' as const })),
	...SAFETY_CAUTION_FLAGS.map((key) => ({ key, tone: 'warn' as const }))
].map(({ key, tone }) => {
	const label = UM_FLAGS.find((f) => f.key === key)!.label;
	return { key, tone, label, short: SHORT_LABELS[key] ?? label };
});

export const SV_DDD_MATCHERS: string[] = [
	'rape',
	'sexual assault',
	'sexual abuse',
	'molest',
	'incest'
];

export function femaleShare(b: GenderBreakdown): number | null {
	const denom = b.female + b.male + b.nonBinary;
	if (denom === 0) return null;
	return b.female / denom;
}

export function leadsFemaleShare(members: CastMember[], topN = 5): number | null {
	if (members.length === 0) return null;
	const top = members.slice(0, Math.min(topN, members.length));
	const denom = top.filter((m) => m.gender !== 'unknown').length;
	if (denom === 0) return null;
	const female = top.filter((m) => m.gender === 'female').length;
	return female / top.length;
}

export function directorOrCrewShare(
	crew: GenderBreakdown,
	departments: CrewDepartment[]
): number | null {
	// Aggregate over the important departments only; fall back to full crew when none present.
	const scored = departments.filter((d) =>
		(PRIORITY_DEPARTMENTS as readonly string[]).includes(d.department)
	);
	if (scored.length === 0) return femaleShare(crew);
	const combined: GenderBreakdown = scored.reduce(
		(acc, d) => ({
			female: acc.female + d.breakdown.female,
			male: acc.male + d.breakdown.male,
			nonBinary: acc.nonBinary + d.breakdown.nonBinary,
			unknown: acc.unknown + d.breakdown.unknown,
			total: acc.total + d.breakdown.total
		}),
		{ female: 0, male: 0, nonBinary: 0, unknown: 0, total: 0 }
	);
	return femaleShare(combined);
}

function scoreShare(
	share: number | null,
	thresholdHigh: number,
	thresholdMid: number
): number | null {
	if (share === null) return null;
	if (share >= thresholdHigh) return 2;
	if (share >= thresholdMid) return 1;
	return 0;
}

/** The CSS custom property of a tone's text colour. */
export const TONE_TOKEN: Record<VerdictTone, string> = {
	success: '--success',
	warn: '--warn',
	danger: '--danger',
	neutral: '--ink-muted'
};

function sexualViolenceTags(ddd: DddResult | null): TriggerTag[] {
	return (ddd?.tags ?? []).filter((tag) => {
		const name = tag.doesName.toLowerCase();
		return SV_DDD_MATCHERS.some((m) => name.includes(m));
	});
}

/** Whether a sexual violence warning on Does the Dog Die has more yes votes than no votes. */
export function hasSexualViolenceWarning(ddd: DddResult | null): boolean {
	return sexualViolenceTags(ddd).some((tag) => tag.yesSum > tag.noSum);
}

/** Whether a sexual violence warning has as many yes votes as no votes: listed, but not rated. */
export function hasTiedSexualViolenceVote(ddd: DddResult | null): boolean {
	return sexualViolenceTags(ddd).some((tag) => tag.yesSum === tag.noSum);
}

export function scoreSafety(
	umData: Record<UmFlagKey, boolean> | null,
	ddd: DddResult | null
): SafetyVerdict {
	const hasUm = umData !== null;
	const hasDdd = ddd !== null && ddd.tags.length > 0;
	const pending = ddd === null; // DDD still streaming

	// Not enough data
	if (!hasUm && !hasDdd) {
		return {
			axis: 'safety',
			tier: 'unknown',
			label: 'Not enough data',
			tone: 'neutral',
			pending
		};
	}

	// UM flag scoring
	type Tier = 'safe' | 'caution' | 'harmful';
	let umTier: Tier = 'safe';
	if (hasUm) {
		const isHarmful = SAFETY_HARMFUL_FLAGS.some((k) => umData[k]);
		const isCaution = !isHarmful && SAFETY_CAUTION_FLAGS.some((k) => umData[k]);
		if (isHarmful) umTier = 'harmful';
		else if (isCaution) umTier = 'caution';
	}

	// DDD escalation (only to harmful)
	const dddEscalates = hasSexualViolenceWarning(ddd);

	// Max severity
	const severityOrder: Tier[] = ['safe', 'caution', 'harmful'];
	const dddTier: Tier | null = dddEscalates ? 'harmful' : null;
	const finalTierStr = [umTier, dddTier]
		.filter((t): t is Tier => t !== null)
		.sort((a, b) => severityOrder.indexOf(b) - severityOrder.indexOf(a))[0];
	const tier = finalTierStr ?? 'safe';

	const meta = SAFETY_META[tier];
	return {
		axis: 'safety',
		tier,
		label: meta.label,
		tone: meta.tone,
		pending
	};
}

export function scoreRepresentation(input: {
	cast: GenderBreakdown;
	crew: GenderBreakdown;
	castMembers: CastMember[];
	crewDepartments: CrewDepartment[];
	bechdel: BechdelLike | null;
	isSeries: boolean;
}): RepVerdict {
	const { cast, crew, castMembers, crewDepartments, bechdel, isSeries } = input;
	const signalsTotal = isSeries ? 3 : 4;

	const castS = femaleShare(cast);
	const leadsS = leadsFemaleShare(castMembers);
	const crewS = directorOrCrewShare(crew, crewDepartments);

	const castScore = scoreShare(castS, 0.7, 0.4);
	const leadsScore = scoreShare(leadsS, 0.7, 0.4);
	const crewScore = scoreShare(crewS, 0.7, 0.4);
	const bechdelScore =
		!isSeries && bechdel !== null
			? bechdel.rating === 3
				? 2
				: bechdel.rating === 2
					? 1
					: 0
			: null;

	// Build signals (single site; included in both unknown and final return)
	const leadsN = Math.min(5, castMembers.length);
	const signals: VerdictSignal[] = [];
	if (leadsScore !== null)
		signals.push({
			label: 'Women in top 5 billed',
			detail: `${Math.round(leadsS! * leadsN)} of ${leadsN}`,
			tone: subTone(leadsScore)
		});
	if (crewScore !== null)
		signals.push({
			label: 'Women in key crew',
			detail: `${Math.round(crewS! * 100)}%`,
			tone: subTone(crewScore)
		});
	if (castScore !== null)
		signals.push({
			label: 'Women in cast',
			detail: `${Math.round(castS! * 100)}%`,
			tone: subTone(castScore)
		});
	if (bechdelScore !== null)
		signals.push({
			label: 'Bechdel Test',
			detail: `${bechdel!.rating} of 3`,
			tone: subTone(bechdelScore)
		});

	const scores = [castScore, leadsScore, crewScore, bechdelScore].filter(
		(s): s is number => s !== null
	);
	const signalsPresent = scores.length;

	if (signalsPresent < 2) {
		return {
			axis: 'representation',
			tier: 'unknown',
			label: 'Not enough data',
			signals,
			signalsPresent,
			signalsTotal,
			tone: 'neutral'
		};
	}

	const avg = scores.reduce((a, b) => a + b, 0) / signalsPresent;

	const tier = avg >= 1.75 ? 'strong' : avg >= 1.0 ? 'mixed' : 'poor';
	const meta = REP_META[tier];
	return {
		axis: 'representation',
		tier,
		label: meta.label,
		signals,
		signalsPresent,
		signalsTotal,
		tone: meta.tone
	};
}
