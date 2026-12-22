import type { GenderBreakdown, CastMember, CrewDepartment } from '#lib/media/types/media.ts';
import type { DddResult } from '#lib/media/types/ddd.ts';
import { UM_FLAGS, type UmFlagKey } from './metrics';
import { PRIORITY_DEPARTMENTS } from './departments';

export type VerdictTone = 'success' | 'warn' | 'danger' | 'neutral';
export type SafetyTier = 'safe' | 'caution' | 'harmful' | 'unknown';
export type RepTier = 'strong' | 'mixed' | 'poor' | 'unknown';

export interface VerdictSignal {
	label: string;
	detail: string;
	present: boolean;
	tone?: VerdictTone;
}

export interface AxisVerdict<Tier extends string> {
	axis: 'safety' | 'representation';
	tier: Tier;
	label: string;
	summary: string;
	signals: VerdictSignal[];
	signalsPresent: number;
	signalsTotal: number;
	tone: VerdictTone;
	pending?: boolean;
}

export type SafetyVerdict = AxisVerdict<SafetyTier> & { axis: 'safety' };
export type RepVerdict = AxisVerdict<RepTier> & { axis: 'representation' };

export interface BechdelLike {
	rating: number;
}

/** CSS custom-property names for a tone: `fg` is text-safe on `soft`, `soft` is the fill. */
export interface ToneTokens {
	fg: string;
	soft: string;
}

/** What a verdict's callout says about a tier. */
export interface TierMeta {
	label: string;
	summary: string;
	tone: VerdictTone;
}

/** The rated safety tiers, best first. The landing and `/resources` list them from here. */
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

const UM_LABELS: Record<UmFlagKey, string> = Object.fromEntries(
	UM_FLAGS.map((f) => [f.key, f.label])
) as Record<UmFlagKey, string>;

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

export function toneTokens(tone: VerdictTone): ToneTokens {
	switch (tone) {
		case 'success':
			return { fg: '--success', soft: '--success-soft' };
		case 'warn':
			return { fg: '--warn', soft: '--warn-soft' };
		case 'danger':
			return { fg: '--danger', soft: '--danger-soft' };
		case 'neutral':
			return { fg: '--ink-muted', soft: '--secondary-soft' };
	}
}

/** Whether a sexual violence warning on Does the Dog Die has more yes votes than no votes. */
export function hasSexualViolenceWarning(ddd: DddResult | null): boolean {
	return (ddd?.tags ?? []).some((tag) => {
		const name = tag.doesName.toLowerCase();
		return tag.yesSum > tag.noSum && SV_DDD_MATCHERS.some((m) => name.includes(m));
	});
}

export function scoreSafety(
	umData: Record<UmFlagKey, boolean> | null,
	ddd: DddResult | null
): SafetyVerdict {
	// Signal presence
	const hasUm = umData !== null;
	const hasDdd = ddd !== null && ddd.tags.length > 0;
	const signalsPresent = (hasUm ? 1 : 0) + (hasDdd ? 1 : 0);
	const signalsTotal = 2;
	const pending = ddd === null; // DDD still streaming

	// Not enough data
	if (!hasUm && !hasDdd) {
		return {
			axis: 'safety',
			tier: 'unknown',
			label: 'Not enough data',
			summary: 'Not enough data to rate content safety.',
			signals: [],
			signalsPresent: 0,
			signalsTotal,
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

	// Build signals list
	const signals: VerdictSignal[] = [];

	// TRUE UM flags in declaration order, skipping noRape
	if (hasUm) {
		for (const f of UM_FLAGS) {
			if (f.key === 'noRape') continue;
			if (umData[f.key]) {
				signals.push({
					label: UM_LABELS[f.key],
					detail: 'Flagged',
					present: true,
					tone: SAFETY_HARMFUL_FLAGS.includes(f.key)
						? 'danger'
						: SAFETY_CAUTION_FLAGS.includes(f.key)
							? 'warn'
							: 'neutral'
				});
			}
		}
	}

	// DDD line when tags present
	if (hasDdd) {
		const n = ddd.tags.length;
		signals.push({
			label: 'Does the Dog Die warnings',
			detail: String(n),
			present: true,
			tone: dddEscalates ? 'danger' : 'neutral'
		});
	}

	// Safe sentinel when nothing flagged
	if (signals.length === 0) {
		signals.push({
			label: 'No sexual violence flagged',
			detail: 'None',
			present: false,
			tone: 'success'
		});
	}

	const meta = SAFETY_META[tier];
	return {
		axis: 'safety',
		tier,
		label: meta.label,
		summary: meta.summary,
		signals,
		signalsPresent,
		signalsTotal,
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
	if (castScore !== null)
		signals.push({
			label: 'Women in cast',
			detail: `${Math.round(castS! * 100)}%`,
			present: true,
			tone: subTone(castScore)
		});
	if (leadsScore !== null)
		signals.push({
			label: 'Women in top 5 billed',
			detail: `${Math.round(leadsS! * leadsN)} of ${leadsN}`,
			present: true,
			tone: subTone(leadsScore)
		});
	if (crewScore !== null)
		signals.push({
			label: 'Women in key crew',
			detail: `${Math.round(crewS! * 100)}%`,
			present: true,
			tone: subTone(crewScore)
		});
	if (bechdelScore !== null)
		signals.push({
			label: 'Bechdel Test',
			detail: `${bechdel!.rating}/3`,
			present: true,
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
			summary: 'Not enough data to rate representation.',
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
		summary: meta.summary,
		signals,
		signalsPresent,
		signalsTotal,
		tone: meta.tone
	};
}
