import { describe, it, expect } from 'vitest';
import { buildCleanTitleIndex, matchUmFilm } from '../um-match.ts';

const index = buildCleanTitleIndex([
	{ id: 'a', cleanTitle: 'ava', year: 2020 },
	{ id: 'b', cleanTitle: 'ava', year: 2017 },
	{ id: 'c', cleanTitle: 'breach', year: 2020 },
	{ id: 'd', cleanTitle: 'host', year: null },
	{ id: 'e', cleanTitle: 'host', year: 2020 },
	{ id: 'f', cleanTitle: 'witch', year: 2016 },
	{ id: 'g', cleanTitle: 'witch', year: 1922 },
	{ id: 'h', cleanTitle: 'it', year: 2016 },
	{ id: 'i', cleanTitle: 'it', year: 2018 }
]);

describe('matchUmFilm', () => {
	it.each([
		[2020, 'exact'],
		[2019, 'near'],
		[2021, 'near'],
		[null, 'unknown']
	])('matches the only film with the key when UM says %s', (year, fit) => {
		expect(matchUmFilm(index, 'breach', year)).toEqual({ kind: 'matched', titleId: 'c', fit });
	});

	it.each([2018, 2022, 1999])('leaves the only film with the key when UM says %s', (year) => {
		expect(matchUmFilm(index, 'breach', year)).toEqual({
			kind: 'ambiguous',
			candidateYears: [2020]
		});
	});

	it('matches the only film with the key when its own year is unknown', () => {
		const undated = buildCleanTitleIndex([{ id: 'x', cleanTitle: 'x', year: null }]);
		expect(matchUmFilm(undated, 'x', 1999)).toMatchObject({ kind: 'matched', titleId: 'x' });
	});

	it('picks among several by the exact year', () => {
		expect(matchUmFilm(index, 'ava', 2017)).toMatchObject({ kind: 'matched', titleId: 'b' });
		expect(matchUmFilm(index, 'ava', 2020)).toMatchObject({ kind: 'matched', titleId: 'a' });
	});

	it('picks among several by the one film a year off when no year is equal', () => {
		expect(matchUmFilm(index, 'witch', 2015)).toMatchObject({ kind: 'matched', titleId: 'f' });
	});

	it('leaves several unmatched when more than one film is a year off', () => {
		expect(matchUmFilm(index, 'it', 2017)).toEqual({
			kind: 'ambiguous',
			candidateYears: [2016, 2018]
		});
	});

	it('leaves several unmatched without a year hit, and lists their years', () => {
		expect(matchUmFilm(index, 'ava', 1999)).toEqual({
			kind: 'ambiguous',
			candidateYears: [2020, 2017]
		});
		expect(matchUmFilm(index, 'host', null)).toEqual({
			kind: 'ambiguous',
			candidateYears: [null, 2020]
		});
	});

	it('reports a key no film has', () => {
		expect(matchUmFilm(index, 'nothing', 2020)).toEqual({ kind: 'no_match' });
	});
});
