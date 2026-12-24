import { and, eq, isNotNull, sql, type SQL } from 'drizzle-orm';
import { db } from '#lib/server/db.ts';
import { comments } from '#db/schema/community.ts';
import { getCommentWithTitle } from './comment-queries.ts';
import { runBatch, type BatchStatement } from './comment-status.ts';
import type { ModerationResult } from './moderation-actions.ts';
import { logWhere } from './moderation-log.ts';
import type { UserRow } from './user-queries.ts';

/** The ids of a comment and of every reply below it, at any depth and in any status. */
const withReplies = (commentId: string): SQL => sql`(
	WITH RECURSIVE down(id) AS (
		SELECT ${commentId}
		UNION
		SELECT c.id FROM comments c JOIN down ON c.parent_id = down.id
	)
	SELECT id FROM down
)`;

/**
 * Recounts `reply_count` on a deleted reply's parent and root from the replies that are left, as
 * the status moves keep it (`comment-status.ts`): a root counts its thread's published replies,
 * any other comment its published direct replies.
 */
const recountAbove = (parentId: string, rootId: string | null): BatchStatement =>
	db
		.update(comments)
		.set({
			replyCount: sql`CASE WHEN ${comments.parentId} IS NULL
				THEN (SELECT count(*) FROM comments r WHERE r.root_id = ${comments.id} AND r.status = 'published')
				ELSE (SELECT count(*) FROM comments r WHERE r.parent_id = ${comments.id} AND r.status = 'published')
				END`,
			updatedAt: sql`${comments.updatedAt}`
		})
		.where(sql`${comments.id} IN (${parentId}, ${rootId ?? parentId})`);

/**
 * Removes a comment's row, in any status, so no placeholder stays in its thread. Every reply below
 * it goes too, and so do their votes, reports and scan labels (the foreign keys cascade). It cannot
 * be undone. The caller lets only an administrator in (`staff-actions.ts`), who may act on any
 * account's comment, so there is no check of the author.
 *
 * The log row is in the same batch. It names the author and the title, because the comment it
 * would point at is gone; the text is not kept. A comment already gone writes nothing.
 */
export async function deleteComment(
	actor: UserRow,
	commentId: string,
	reason: string | null
): Promise<ModerationResult> {
	const found = await getCommentWithTitle(commentId);
	if (!found) return { ok: false, reason: 'not-found' };
	const { comment, title } = found;

	// Read before the batch removes them: the profiles that list one of the replies.
	const replyAuthors = await db
		.selectDistinct({ userId: comments.userId })
		.from(comments)
		.where(
			and(
				isNotNull(comments.parentId),
				eq(comments.status, 'published'),
				sql`${comments.id} IN ${withReplies(commentId)}`
			)
		);
	const [, deleted] = await runBatch([
		logWhere(
			actor.id,
			'delete',
			{ userId: comments.userId, titleId: comments.titleId, reason },
			comments,
			eq(comments.id, commentId)
		),
		db.delete(comments).where(eq(comments.id, commentId)).returning({ id: comments.id }),
		...(comment.parentId ? [recountAbove(comment.parentId, comment.rootId)] : [])
	]);
	if (!Array.isArray(deleted) || deleted.length === 0) return { ok: false, reason: 'not-found' };
	return {
		ok: true,
		title,
		authorId: comment.userId,
		replyAuthorIds: replyAuthors.map((row) => row.userId)
	};
}
