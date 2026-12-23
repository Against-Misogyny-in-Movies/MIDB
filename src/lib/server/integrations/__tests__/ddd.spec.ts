import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { env } from '#lib/server/env.ts';
import { clearCache } from '#lib/server/cache/index.ts';

// ── Shared mock helpers ────────────────────────────────────────────────────

function mockSearchResponse(items: object[]) {
	return { ok: true, json: async () => ({ items }) } as Response;
}

function mockMediaResponse(stats: object[], itemType?: object) {
	return {
		ok: true,
		json: async () => ({
			item: itemType ? { itemType } : undefined,
			topicItemStats: stats
		})
	} as Response;
}

// ── getTriggerTagsLive ────────────────────────────────────────────────────

describe('getTriggerTagsLive', () => {
	beforeEach(() => vi.resetAllMocks());

	it('returns EMPTY for null imdbId', async () => {
		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		const { result } = await getTriggerTagsLive(null);
		expect(result).toEqual({ itemId: null, tags: [], isSeries: false });
	});

	it('sends the API key from the Worker env', async () => {
		env.DDD_API_KEY = 'test-key';
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockSearchResponse([]));
		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();
		await getTriggerTagsLive('tt0000001');
		delete env.DDD_API_KEY;
		expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({
			headers: { 'X-API-KEY': 'test-key', Accept: 'application/json' }
		});
	});

	it('maps TopicId, index1→season, index2→episode correctly', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(mockSearchResponse([{ id: 42 }]))
			.mockResolvedValueOnce(
				mockMediaResponse([
					{
						topicItemId: 1,
						TopicId: 10,
						doesName: 'Dog dies',
						yesSum: 100,
						noSum: 5,
						comment: 'Yes',
						index1: null,
						index2: null
					},
					{
						topicItemId: 2,
						TopicId: 11,
						doesName: 'Violence',
						yesSum: 50,
						noSum: 3,
						comment: null,
						index1: 2,
						index2: 4
					}
				])
			);

		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result } = await getTriggerTagsLive('tt0052080');
		expect(result.itemId).toBe(42);
		expect(result.tags).toHaveLength(2);
		expect(result.tags[0]).toMatchObject({
			topicItemId: 1,
			topicId: 10,
			season: null,
			episode: null
		});
		expect(result.tags[1]).toMatchObject({ topicItemId: 2, topicId: 11, season: 2, episode: 4 });
	});

	it('drops rows where yesSum < noSum', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(mockSearchResponse([{ id: 99 }]))
			.mockResolvedValueOnce(
				mockMediaResponse([
					{
						topicItemId: 1,
						TopicId: 1,
						doesName: 'Dog dies',
						yesSum: 10,
						noSum: 5,
						comment: null,
						index1: null,
						index2: null
					},
					{
						topicItemId: 2,
						TopicId: 2,
						doesName: 'Happy ending',
						yesSum: 5,
						noSum: 100,
						comment: null,
						index1: null,
						index2: null
					}
				])
			);

		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result } = await getTriggerTagsLive('tt1111111');
		expect(result.tags).toHaveLength(1);
		expect(result.tags[0].topicId).toBe(1);
	});

	it('returns empty result when DDD search returns no items', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockSearchResponse([]));

		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result } = await getTriggerTagsLive('tt9999999');
		expect(result).toEqual({ itemId: null, tags: [], isSeries: false });
	});

	it('cache key is prefixed imdb: and second call skips fetch', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(mockSearchResponse([{ id: 42 }]))
			.mockResolvedValueOnce(
				mockMediaResponse([
					{
						topicItemId: 1,
						TopicId: 1,
						doesName: 'Dog dies',
						yesSum: 10,
						noSum: 1,
						comment: null,
						index1: null,
						index2: null
					}
				])
			);

		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result: first } = await getTriggerTagsLive('tt0052080');
		const { result: second } = await getTriggerTagsLive('tt0052080');

		expect(second).toEqual(first);
		expect(fetchSpy).toHaveBeenCalledTimes(2); // search + media, not 4
	});
});

// ── getTriggerTagsForSeries ───────────────────────────────────────────────

describe('getTriggerTagsForSeries', () => {
	beforeEach(() => vi.resetAllMocks());

	it('selects TV item by tmdbid match (itemType.id === 16)', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(
				mockSearchResponse([
					{ id: 10, tmdbid: 9999, itemType: { id: 15 }, releaseYear: 2011 }, // movie — skip
					{ id: 678166, tmdbid: 1399, itemType: { id: 16 }, releaseYear: 2011 } // TV — match
				])
			)
			.mockResolvedValueOnce(
				mockMediaResponse(
					[
						{
							topicItemId: 5,
							TopicId: 20,
							doesName: 'Dragons',
							yesSum: 200,
							noSum: 10,
							comment: null,
							index1: 1,
							index2: 1
						}
					],
					{ index1: 'season' }
				)
			);

		const { getTriggerTagsForSeries } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result } = await getTriggerTagsForSeries({
			title: 'Game of Thrones',
			tmdbId: '1399',
			firstAirDate: '2011-04-17'
		});

		expect(result.itemId).toBe(678166);
		expect(result.isSeries).toBe(true);
		expect(result.tags[0]).toMatchObject({ topicItemId: 5, season: 1, episode: 1 });
	});

	it('falls back to releaseYear when no tmdbid match', async () => {
		vi.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(
				mockSearchResponse([
					{ id: 500, tmdbid: 9000, itemType: { id: 16 }, releaseYear: 2008 } // wrong tmdb, right year
				])
			)
			.mockResolvedValueOnce(mockMediaResponse([]));

		const { getTriggerTagsForSeries } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result } = await getTriggerTagsForSeries({
			title: 'Breaking Bad',
			tmdbId: '1396',
			firstAirDate: '2008-01-20'
		});

		expect(result.itemId).toBe(500);
	});

	it('returns EMPTY with isSeries:true when no match found', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockSearchResponse([]));

		const { getTriggerTagsForSeries } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const { result } = await getTriggerTagsForSeries({
			title: 'Unknown Show',
			tmdbId: '99999',
			firstAirDate: '2020-01-01'
		});

		expect(result).toEqual({ itemId: null, tags: [], isSeries: true });
	});

	it('cache key is prefixed tmdb: and second call skips fetch', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(
				mockSearchResponse([{ id: 678166, tmdbid: 1399, itemType: { id: 16 }, releaseYear: 2011 }])
			)
			.mockResolvedValueOnce(mockMediaResponse([]));

		const { getTriggerTagsForSeries } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const series = { title: 'Game of Thrones', tmdbId: '1399', firstAirDate: '2011-04-17' };
		const { result: first } = await getTriggerTagsForSeries(series);
		const { result: second } = await getTriggerTagsForSeries(series);

		expect(second).toEqual(first);
		expect(fetchSpy).toHaveBeenCalledTimes(2);
	});
});

// ── Failed upstream answers ──────────────────────────────────────────────

describe('a non-OK upstream answer', () => {
	const failed = { ok: false, status: 503, json: async () => ({}) } as Response;

	beforeEach(() => {
		vi.resetAllMocks();
		vi.useFakeTimers();
	});
	afterEach(() => vi.useRealTimers());

	it('is cached for 60 seconds, not an hour', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(failed)
			.mockResolvedValueOnce(mockSearchResponse([]));
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		expect((await getTriggerTagsLive('tt0000009')).failed).toBe(true);
		expect(log).toHaveBeenCalledWith('[ddd] search answered 503');
		await getTriggerTagsLive('tt0000009');
		expect(fetchSpy).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(61 * 1000);
		await getTriggerTagsLive('tt0000009');
		expect(fetchSpy).toHaveBeenCalledTimes(2);

		// The retry succeeded (no items), so this answer lasts the full hour.
		vi.advanceTimersByTime(30 * 60 * 1000);
		expect((await getTriggerTagsLive('tt0000009')).failed).toBe(false);
		expect(fetchSpy).toHaveBeenCalledTimes(2);
	});

	it('covers a failed media request for a found item too', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(mockSearchResponse([{ id: 7 }]))
			.mockResolvedValueOnce(failed)
			.mockResolvedValueOnce(mockSearchResponse([{ id: 7 }]))
			.mockResolvedValueOnce(mockMediaResponse([]));
		const { getTriggerTagsLive } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		// No item id: an entry without tags would read as "no warnings".
		expect(await getTriggerTagsLive('tt0000010')).toEqual({
			result: { itemId: null, tags: [], isSeries: false },
			failed: true
		});
		vi.advanceTimersByTime(61 * 1000);
		await getTriggerTagsLive('tt0000010');
		expect(fetchSpy).toHaveBeenCalledTimes(4);
	});

	it('applies to a series search as well', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(failed)
			.mockResolvedValueOnce(mockSearchResponse([]));
		const { getTriggerTagsForSeries } = await import('#lib/server/integrations/ddd.ts');
		await clearCache();

		const series = { title: 'X', tmdbId: '555', firstAirDate: '2020-01-01' };
		await expect(getTriggerTagsForSeries(series)).resolves.toEqual({
			result: { itemId: null, tags: [], isSeries: true },
			failed: true
		});
		vi.advanceTimersByTime(61 * 1000);
		await getTriggerTagsForSeries(series);
		expect(fetchSpy).toHaveBeenCalledTimes(2);
	});
});
