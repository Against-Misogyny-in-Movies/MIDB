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
		'T-Series',
		'Illumination',
		'The Walt Disney Company',
		'DisneyToon Studios',
		'Dimension Films',
		'Warner Independent Pictures',
		'Columbia TriStar'
	])('knows %s, whatever its punctuation, case and accents', (company) => {
		expect(hasMajorStudio(['A24', company])).toBe(true);
	});

	it.each([
		'Wanda Visión',
		'Wanda Films',
		'Illumination Films',
		'Universal Production Partners',
		'Tohoku Film'
	])('does not take %s for the studio its name starts like', (company) => {
		expect(hasMajorStudio([company])).toBe(false);
	});

	it('is false for independent companies and for none', () => {
		expect(hasMajorStudio(['A24', 'PASTEL', 'Lilies Films', 'BBC Film'])).toBe(false);
		expect(hasMajorStudio([])).toBe(false);
	});
});
