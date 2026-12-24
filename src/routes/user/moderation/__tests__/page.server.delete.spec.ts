import { error } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const requireRole = vi.fn();
const deleteComment = vi.fn();
const purgeTitlesComments = vi.fn();
const purgeProfiles = vi.fn();

vi.mock('#lib/server/auth/guards.ts', () => ({
	requireRole: (...args: unknown[]) => requireRole(...args)
}));
vi.mock('#lib/server/data/comment-delete.ts', () => ({
	deleteComment: (...args: unknown[]) => deleteComment(...args)
}));
vi.mock('#lib/server/http/purge-title.ts', () => ({
	purgeTitlesComments: (...args: unknown[]) => purgeTitlesComments(...args),
	purgeProfiles: (...args: unknown[]) => purgeProfiles(...args),
	purgeTitlesReports: vi.fn()
}));

const { actions } = await import('../+page.server');

const ADMIN = { id: 'admin-1', role: 'administrator' };
const TITLE = { id: 't1', kind: 'movie', tmdbId: 348, name: 'Alien' };

function run(fields: Record<string, string>) {
	const body = new FormData();
	for (const [key, value] of Object.entries(fields)) body.set(key, value);
	const event = {
		locals: {},
		request: new Request('http://localhost/user/moderation', { method: 'POST', body })
	};
	return actions.delete(event as unknown as Parameters<typeof actions.delete>[0]);
}

beforeEach(() => {
	requireRole.mockReset().mockResolvedValue(ADMIN);
	deleteComment
		.mockReset()
		.mockResolvedValue({ ok: true, title: TITLE, authorId: 'u1', replyAuthorIds: ['u2'] });
	purgeTitlesComments.mockReset();
	purgeProfiles.mockReset();
});

describe('?/delete', () => {
	it('lets only an administrator in: a moderator gets 403 and nothing changes', async () => {
		requireRole.mockImplementation(async (_locals, roles: string[]) => {
			if (!roles.includes('moderator')) error(403, 'Forbidden');
			return { id: 'mod-1', role: 'moderator' };
		});
		await expect(run({ id: 'c1' })).rejects.toMatchObject({ status: 403 });
		expect(deleteComment).not.toHaveBeenCalled();
	});

	it('deletes the comment, then purges its title and every profile that listed it or a reply', async () => {
		expect(await run({ id: 'c1', reason: ' advert ' })).toEqual({ id: 'c1', done: 'delete' });
		expect(deleteComment).toHaveBeenCalledExactlyOnceWith(ADMIN, 'c1', 'advert');
		expect(purgeTitlesComments).toHaveBeenCalledExactlyOnceWith([TITLE]);
		expect(purgeProfiles).toHaveBeenCalledExactlyOnceWith(['u1', 'u2']);
	});

	it('answers 404 for a comment already gone and purges nothing', async () => {
		deleteComment.mockResolvedValue({ ok: false, reason: 'not-found' });
		expect(await run({ id: 'c1' })).toMatchObject({ status: 404, data: { id: 'c1' } });
		expect(purgeTitlesComments).not.toHaveBeenCalled();
	});
});
