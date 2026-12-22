import { describe, expect, test } from 'vitest';
import type { LandingFilm } from '#lib/media/types/landing.ts';
import { filmSentence } from '#lib/media/utils/filmSentence.ts';

const film = (over: Partial<LandingFilm>): LandingFilm => ({
	title: 'X',
	tmdbId: 1,
	backdropPath: '/x.jpg',
	bechdelRating: 3,
	umConcerns: 0,
	dddSexualViolence: false,
	safety: { tier: 'safe', label: 'Safer to watch' },
	...over
});
const harmful = { tier: 'harmful', label: 'Harmful content' } as const;

describe('filmSentence', () => {
	test('both good: "and"', () => {
		expect(filmSentence(film({}))).toEqual({
			safety: { text: 'has no sexual violence concerns', tone: 'pos' },
			joiner: 'and',
			bechdel: { text: 'passes the Bechdel Test', tone: 'pos' }
		});
	});

	test('one good, one not: "but"', () => {
		const s = filmSentence(film({ umConcerns: 1, safety: harmful }));
		expect(s.joiner).toBe('but');
		expect(s.safety).toEqual({ text: 'has 1 sexual violence concern', tone: 'neg' });
		expect(filmSentence(film({ bechdelRating: 1 })).joiner).toBe('but');
	});

	test('both not good: "and"', () => {
		const s = filmSentence(
			film({
				bechdelRating: 2,
				umConcerns: 4,
				safety: { tier: 'caution', label: 'Watch with caution' }
			})
		);
		expect(s.bechdel).toEqual({ text: 'scores 2/3 on the Bechdel Test', tone: 'mid' });
		expect(s.safety).toEqual({ text: 'has 4 sexual violence concerns', tone: 'mid' });
		expect(s.joiner).toBe('and');
	});

	test('a missing rating or entry says so, in the neutral tone', () => {
		const noEntry = filmSentence(film({ bechdelRating: 0, umConcerns: null }));
		expect(noEntry.safety).toEqual({ text: 'has no Unconsenting Media entry', tone: 'neutral' });
		expect(noEntry.joiner).toBe('and');
		expect(filmSentence(film({ bechdelRating: null })).bechdel).toEqual({
			text: 'no Bechdel Test rating',
			tone: 'neutral'
		});
	});

	test("without an answer from Does the Dog Die, no concerns are Unconsenting Media's alone", () => {
		expect(filmSentence(film({ dddSexualViolence: null })).safety).toEqual({
			text: 'has no Unconsenting Media concerns',
			tone: 'pos'
		});
		const unanswered = { tier: 'unknown', label: 'Not enough data' } as const;
		expect(filmSentence(film({ dddSexualViolence: null, safety: unanswered })).safety.tone).toBe(
			'neutral'
		);
	});

	test.each([0, null])(
		'a Does the Dog Die warning is never read as no concerns (UM: %s)',
		(umConcerns) => {
			const s = filmSentence(film({ umConcerns, dddSexualViolence: true, safety: harmful }));
			expect(s.safety).toEqual({ text: 'has a sexual violence warning', tone: 'neg' });
			expect(s.joiner).toBe('but');
		}
	);
});
