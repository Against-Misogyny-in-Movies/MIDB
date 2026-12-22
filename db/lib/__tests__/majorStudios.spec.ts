import { describe, expect, it } from 'vitest';
import { hasMajorStudio } from '../majorStudios.ts';

describe('hasMajorStudio', () => {
	it.each([
		'Warner Bros. Pictures',
		'Metro-Goldwyn-Mayer',
		'Focus Features',
		'Netflix',
		'Pathé',
		'TOHO',
		'T-Series'
	])('knows %s, whatever its punctuation, case and accents', (company) => {
		expect(hasMajorStudio(['A24', company])).toBe(true);
	});

	it('reads whole words only, so a longer name is another company', () => {
		expect(hasMajorStudio(['Universality Films', 'Tohoku Film', 'Wandavision Indie'])).toBe(false);
	});

	it('is false for independent companies and for none', () => {
		expect(hasMajorStudio(['A24', 'PASTEL', 'Lilies Films', 'BBC Film'])).toBe(false);
		expect(hasMajorStudio([])).toBe(false);
	});
});
