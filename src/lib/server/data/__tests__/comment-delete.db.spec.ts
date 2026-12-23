import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db.ts';
import { users } from '#db/schema/auth.ts';
import { titles } from '#db/schema/titles.ts';
import {
	commentAiLabels,
	commentReports,
	comments,
	commentVotes,
	moderationActions
} from '#db/schema/community.ts';
import { userValues } from '#db/test/users.ts';
import { deleteComment } from '#lib/server/data/comment-delete.ts';
import { hideComment } from '#lib/server/data/moderation-actions.ts';
import { listRecentActions } from '#lib/server/data/recent-actions.ts';
import type { UserRow } from '#lib/server/data/user-queries.ts';

let admin: UserRow;
let titleId: string;

type Values = Partial<typeof comments.$inferInsert>;
const add = (id: string, userId: string, over: Values = {}) =>
	db
		.insert(comments)
		.values({ id, titleId, userId, body: `Text of ${id}`, status: 'published', ...over });

const left = async () =>
	Object.fromEntries((await db.select().from(comments)).map((c) => [c.id, c.replyCount]));

/** root <- a <- a1 (published) and a2 (pending); root <- b. */
beforeEach(async () => {
	for (const id of ['u1', 'u2', 'u3', 'u4']) await db.insert(users).values(userValues(id));
	await db.insert(users).values(userValues('admin', { role: 'administrator' }));
	[admin] = await db.select().from(users).where(eq(users.id, 'admin'));
	[{ id: titleId }] = await db
		.insert(titles)
		.values({ kind: 'movie', title: 'Alien', cleanTitle: 'alien', tmdbId: 348 })
		.returning({ id: titles.id });
	await add('root', 'u1', { replyCount: 3 });
	await add('a', 'u2', { parentId: 'root', rootId: 'root', replyCount: 1 });
	await add('a1', 'u3', { parentId: 'a', rootId: 'root' });
	await add('a2', 'u4', { parentId: 'a', rootId: 'root', status: 'pending' });
	await add('b', 'u4', { parentId: 'root', rootId: 'root' });
});

describe('deleteComment', () => {
	it('removes a reply with every reply below it and recounts the thread', async () => {
		expect(await deleteComment(admin, 'a', null)).toMatchObject({
			ok: true,
			title: { tmdbId: 348 },
			authorId: 'u2',
			replyAuthorIds: expect.arrayContaining(['u3'])
		});
		expect(await left()).toEqual({ root: 1, b: 0 });
	});

	it('recounts the parent of a reply to a reply', async () => {
		await deleteComment(admin, 'a1', null);
		expect(await left()).toEqual({ root: 2, a: 0, a2: 0, b: 0 });
	});

	it('removes a root with its whole thread, votes, reports and labels', async () => {
		await db.insert(commentVotes).values({ commentId: 'a', userId: 'u1', value: 1 });
		await db.insert(commentReports).values({ commentId: 'root', reporterId: 'u2', reason: 'spam' });
		await db.insert(commentAiLabels).values({
			commentId: 'root',
			concern: 'x',
			matched: true,
			categories: '[]',
			severity: 0,
			reason: 'x',
			model: 'x'
		});
		await deleteComment(admin, 'root', null);
		expect(await left()).toEqual({});
		for (const table of [commentVotes, commentReports, commentAiLabels]) {
			expect(await db.select().from(table)).toEqual([]);
		}
	});

	it.each(['pending', 'hidden', 'rejected', 'deleted'] as const)(
		'removes a %s comment that stands as a placeholder',
		async (status) => {
			await db.update(comments).set({ status }).where(eq(comments.id, 'root'));
			expect(await deleteComment(admin, 'root', null)).toMatchObject({ ok: true });
			expect(await left()).toEqual({});
		}
	);

	it('logs the author, the title and the note, and keeps the earlier log rows', async () => {
		await hideComment(admin, 'b', null, 'spam');
		await deleteComment(admin, 'b', 'an advert');
		const log = (await listRecentActions()).items;
		expect(log).toHaveLength(2);
		expect(log.find((entry) => entry.action === 'delete')).toMatchObject({
			reason: 'an advert',
			actor: { id: 'admin' },
			targetUser: { id: 'u4' },
			title: { name: 'Alien' },
			commentId: null,
			commentBody: null
		});
		expect(log.find((entry) => entry.action === 'hide')).toMatchObject({ commentId: null });
	});

	it('answers not-found for a comment already gone, and logs nothing', async () => {
		expect(await deleteComment(admin, 'missing', null)).toEqual({ ok: false, reason: 'not-found' });
		expect(await db.select().from(moderationActions)).toEqual([]);
	});
});
