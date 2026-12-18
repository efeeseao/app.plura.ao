import { z } from "zod";

import { MAX_COMMENT_LENGTH, reportReasons } from "@/features/comments/limits";

export { MAX_COMMENT_LENGTH, reportReasons } from "@/features/comments/limits";

/** How many comments a project shows at once, replies apart. */
export const MAX_THREADS = 100;

/** A comment as it is kept: trimmed, with at most one empty line between paragraphs. */
export function tidyBody(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const body = z
  .string()
  .max(MAX_COMMENT_LENGTH * 2, "O comentário é demasiado longo.")
  .transform(tidyBody)
  .pipe(
    z
      .string()
      .min(1, "Escreva o comentário.")
      .max(MAX_COMMENT_LENGTH, `Use no máximo ${MAX_COMMENT_LENGTH} caracteres.`),
  );

const id = z.string().min(1).max(40);

export const newCommentSchema = z.object({
  projectId: id,
  /** The comment being answered, when this is a reply. */
  parentId: id.optional(),
  body,
});

export const editCommentSchema = z.object({ commentId: id, body });
export const commentIdSchema = z.object({ commentId: id });

export const reportSchema = z.object({
  commentId: id,
  reason: z.enum(reportReasons.map((reason) => reason.value)),
});

interface StoredComment {
  authorId: string | null;
  parentId: string | null;
  projectId: string;
  status: string;
  deletedAt: Date | null;
}

/** Whether people can read a comment: not hidden by the team, not deleted by its author. */
export function isReadable(comment: Pick<StoredComment, "status" | "deletedAt">): boolean {
  return comment.status === "visible" && comment.deletedAt === null;
}

/** Why a comment cannot be answered, or nothing when it can. Replies go one level deep. */
export function replyRefusal(parent: StoredComment | null, projectId: string): string | undefined {
  if (parent?.projectId !== projectId || !isReadable(parent)) {
    return "O comentário a que responde já não está disponível.";
  }
  if (parent.parentId !== null) {
    return "Só é possível responder a um comentário, não a uma resposta.";
  }
  return undefined;
}

/** Only the author changes or deletes a comment, and only while people can read it. */
export function canChange(comment: StoredComment | null, userId: string): boolean {
  if (!comment) {
    return false;
  }
  return comment.authorId === userId && isReadable(comment);
}

/** Nobody votes for, or reports, their own comment, or one that is no longer readable. */
export function canReact(comment: StoredComment | null, userId: string): boolean {
  if (!comment) {
    return false;
  }
  return comment.authorId !== userId && isReadable(comment);
}

/** The first lines of a comment, for an email or a list. */
export function excerpt(text: string, length = 200): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= length ? flat : `${flat.slice(0, length - 1).trimEnd()}…`;
}

interface Notice {
  userId: string;
  kind: "comment" | "reply";
}

/**
 * Who hears about a new comment: the owner of the project, and the author of
 * the comment being answered. Never the person who wrote it, and nobody twice
 * (an owner answered on their own project hears of the reply).
 */
export function recipientsOf(comment: {
  authorId: string;
  ownerId: string;
  parentAuthorId: string | null;
}): Notice[] {
  const notices: Notice[] = [];
  if (comment.parentAuthorId && comment.parentAuthorId !== comment.authorId) {
    notices.push({ userId: comment.parentAuthorId, kind: "reply" });
  }
  if (comment.ownerId !== comment.authorId && comment.ownerId !== comment.parentAuthorId) {
    notices.push({ userId: comment.ownerId, kind: "comment" });
  }
  return notices;
}

export function commentHref(slug: string, id: string): string {
  return `/projectos/${slug}?comentario=${encodeURIComponent(id)}#comentario-${encodeURIComponent(id)}`;
}
