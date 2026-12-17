import { db } from "@/lib/db";

type Client = Pick<ReturnType<typeof db>, "projectComment" | "project" | "commentVote">;

/** Sets a project's comment count to the comments people can actually read. */
export async function recountComments(client: Client, projectId: string) {
  const commentCount = await client.projectComment.count({
    where: { projectId, status: "visible", deletedAt: null },
  });
  await client.project.update({ where: { id: projectId }, data: { commentCount } });
  return commentCount;
}

/** Sets a comment's score to the votes it has. */
export async function recountCommentVotes(client: Client, commentId: string) {
  const score = await client.commentVote.count({ where: { commentId } });
  await client.projectComment.update({ where: { id: commentId }, data: { score } });
  return score;
}

/**
 * Takes a comment out. With replies under it, it is emptied and marked
 * deleted so the replies keep their place; without, the row goes. A deleted
 * comment whose last reply is removed goes with it.
 */
export async function removeComment(client: Client, commentId: string) {
  const comment = await client.projectComment.findUnique({
    where: { id: commentId },
    select: { parentId: true, _count: { select: { replies: true } } },
  });
  if (!comment) {
    return;
  }
  if (comment._count.replies > 0) {
    await client.projectComment.update({
      where: { id: commentId },
      data: { body: "", deletedAt: new Date(), score: 0 },
    });
    await client.commentVote.deleteMany({ where: { commentId } });
    return;
  }
  await client.projectComment.delete({ where: { id: commentId } });
  if (comment.parentId) {
    const parent = await client.projectComment.findUnique({
      where: { id: comment.parentId },
      select: { deletedAt: true, _count: { select: { replies: true } } },
    });
    if (parent?.deletedAt && parent._count.replies === 0) {
      await client.projectComment.delete({ where: { id: comment.parentId } });
    }
  }
}

/** What an account leaves behind in the conversations, noted before it is deleted. */
export async function commentTraceOf(userId: string) {
  const [comments, votes] = await Promise.all([
    db().projectComment.findMany({
      where: { authorId: userId },
      select: { id: true, projectId: true, parentId: true },
      // Replies first, so a parent is judged after its own replies are gone.
      orderBy: { parentId: { sort: "asc", nulls: "last" } },
    }),
    db().commentVote.findMany({ where: { userId }, select: { commentId: true } }),
  ]);
  return { comments, votedCommentIds: votes.map((vote) => vote.commentId) };
}

/** After an account is deleted: its comments go, and the counts it touched are redone. */
export async function clearCommentTrace(trace: Awaited<ReturnType<typeof commentTraceOf>>) {
  const client = db();
  for (const comment of trace.comments) {
    await removeComment(client, comment.id);
  }
  for (const projectId of new Set(trace.comments.map((comment) => comment.projectId))) {
    // The project itself may have gone with the account.
    await recountComments(client, projectId).catch(() => undefined);
  }
  for (const commentId of trace.votedCommentIds) {
    await recountCommentVotes(client, commentId).catch(() => undefined);
  }
}
