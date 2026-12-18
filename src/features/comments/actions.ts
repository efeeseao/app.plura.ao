"use server";

import { refresh } from "next/cache";

import { accountIsHidden, HIDDEN_ACCOUNT_REFUSAL } from "@/features/admin/sanctions";
import { commentEmail } from "@/features/auth/emails";
import { limitReached } from "@/features/auth/limiter";
import {
  canChange,
  canReact,
  commentHref,
  commentIdSchema,
  editCommentSchema,
  excerpt,
  newCommentSchema,
  recipientsOf,
  replyRefusal,
  reportSchema,
} from "@/features/comments/rules";
import { recountComments, recountCommentVotes, removeComment } from "@/features/comments/store";
import { commentPosted, commentReported } from "@/features/notifications/events";
import { db, patientTransaction } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { type CurrentUser, getCurrentUser } from "@/lib/session";

export type CommentResult = { ok: true } | { ok: false; error: string };
export type CommentVoteResult =
  { ok: true; score: number; voted: boolean } | { ok: false; error: string };

const SIGN_IN = "Entre na sua conta para participar na conversa.";
const GONE = "Este comentário já não está disponível.";
const FAILED = "Não foi possível concluir. Tente outra vez.";

const stored = {
  authorId: true,
  parentId: true,
  projectId: true,
  status: true,
  deletedAt: true,
} as const;

async function member(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.onboarded ? user : null;
}

/** Emails the people a new comment concerns, each only if they still want them. */
async function notify(comment: {
  id: string;
  body: string;
  author: CurrentUser;
  project: { name: string; slug: string; ownerId: string };
  parentAuthorId: string | null;
}) {
  const notices = recipientsOf({
    authorId: comment.author.id,
    ownerId: comment.project.ownerId,
    parentAuthorId: comment.parentAuthorId,
  });
  if (notices.length === 0) {
    return;
  }
  // Behind the bell for everyone concerned; by email only for those who want it.
  await commentPosted(notices, {
    id: comment.id,
    from: comment.author.name,
    project: comment.project,
  });
  const people = await db().user.findMany({
    where: { id: { in: notices.map((notice) => notice.userId) } },
    select: {
      id: true,
      name: true,
      email: true,
      profile: { select: { notifyComments: true, notifyReplies: true } },
    },
  });
  const base = env().BETTER_AUTH_URL;
  for (const notice of notices) {
    const person = people.find((item) => item.id === notice.userId);
    const wanted =
      notice.kind === "reply" ? person?.profile?.notifyReplies : person?.profile?.notifyComments;
    // No profile yet means the preferences were never changed: the default is to tell them.
    if (!person || wanted === false) {
      continue;
    }
    try {
      await sendEmail(
        commentEmail(person, {
          kind: notice.kind,
          from: comment.author.name,
          project: comment.project.name,
          excerpt: excerpt(comment.body),
          url: `${base}${commentHref(comment.project.slug, comment.id)}`,
          settingsUrl: `${base}/definicoes/preferencias`,
        }),
      );
    } catch (error) {
      console.error("Could not send a comment notification", error);
    }
  }
}

/** Writes a comment on a published project, or a reply to one of its comments. */
export async function addComment(input: unknown): Promise<CommentResult> {
  const user = await member();
  if (!user) {
    return { ok: false, error: SIGN_IN };
  }
  const parsed = newCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? FAILED };
  }
  const { projectId, parentId, body } = parsed.data;
  const limited = await limitReached("comment-create", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  if (await accountIsHidden(user.id)) {
    return { ok: false, error: HIDDEN_ACCOUNT_REFUSAL };
  }

  try {
    const project = await db().project.findFirst({
      where: { id: projectId, status: "published", slug: { not: null } },
      select: { name: true, slug: true, ownerId: true },
    });
    if (!project?.slug) {
      return { ok: false, error: "Este projecto não está publicado." };
    }
    const parent = parentId
      ? await db().projectComment.findUnique({ where: { id: parentId }, select: stored })
      : null;
    if (parentId) {
      const refusal = replyRefusal(parent, projectId);
      if (refusal) {
        return { ok: false, error: refusal };
      }
    }
    const created = await db().projectComment.create({
      data: { projectId, parentId: parentId ?? null, authorId: user.id, body },
      select: { id: true },
    });
    await recountComments(db(), projectId);

    // A failed email must not undo a comment that is already saved.
    await notify({
      id: created.id,
      body,
      author: user,
      project: { ...project, slug: project.slug },
      parentAuthorId: parent?.authorId ?? null,
    }).catch((error: unknown) => {
      console.error("Could not notify about a comment", error);
    });
  } catch (error) {
    console.error("Could not save the comment", error);
    return { ok: false, error: FAILED };
  }
  refresh();
  return { ok: true };
}

/** Changes the text of one's own comment. It shows as edited from then on. */
export async function editComment(input: unknown): Promise<CommentResult> {
  const user = await member();
  if (!user) {
    return { ok: false, error: SIGN_IN };
  }
  const parsed = editCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? FAILED };
  }
  try {
    const comment = await db().projectComment.findUnique({
      where: { id: parsed.data.commentId },
      select: stored,
    });
    if (!canChange(comment, user.id)) {
      return { ok: false, error: GONE };
    }
    await db().projectComment.update({
      where: { id: parsed.data.commentId },
      data: { body: parsed.data.body, editedAt: new Date() },
    });
  } catch (error) {
    console.error("Could not edit the comment", error);
    return { ok: false, error: FAILED };
  }
  refresh();
  return { ok: true };
}

/** Deletes one's own comment. Replies under it stay, under a note that it was deleted. */
export async function deleteComment(input: unknown): Promise<CommentResult> {
  const user = await member();
  if (!user) {
    return { ok: false, error: SIGN_IN };
  }
  const parsed = commentIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: FAILED };
  }
  try {
    const comment = await db().projectComment.findUnique({
      where: { id: parsed.data.commentId },
      select: stored,
    });
    if (!comment || !canChange(comment, user.id)) {
      return { ok: false, error: GONE };
    }
    await db().$transaction(async (tx) => {
      await removeComment(tx, parsed.data.commentId);
      await recountComments(tx, comment.projectId);
    }, patientTransaction);
  } catch (error) {
    console.error("Could not delete the comment", error);
    return { ok: false, error: FAILED };
  }
  refresh();
  return { ok: true };
}

/** Votes for a comment, or takes the vote back when it was already given. */
export async function voteComment(input: unknown): Promise<CommentVoteResult> {
  const user = await member();
  if (!user) {
    return { ok: false, error: SIGN_IN };
  }
  const parsed = commentIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: FAILED };
  }
  const { commentId } = parsed.data;
  const limited = await limitReached("comment-vote", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  try {
    return await db().$transaction(async (tx) => {
      const comment = await tx.projectComment.findUnique({
        where: { id: commentId },
        select: stored,
      });
      if (!canReact(comment, user.id)) {
        return {
          ok: false as const,
          error: comment?.authorId === user.id ? "Não pode votar no seu comentário." : GONE,
        };
      }
      const key = { commentId_userId: { commentId, userId: user.id } };
      const existing = await tx.commentVote.findUnique({ where: key });
      if (existing) {
        await tx.commentVote.delete({ where: key });
      } else {
        await tx.commentVote.create({ data: { commentId, userId: user.id } });
      }
      const score = await recountCommentVotes(tx, commentId);
      return { ok: true as const, score, voted: !existing };
    }, patientTransaction);
  } catch (error) {
    console.error("Could not record the comment vote", error);
    return { ok: false, error: FAILED };
  }
}

/** Tells the team a comment breaks the rules. Once per person: a second report changes nothing. */
export async function reportComment(input: unknown): Promise<CommentResult> {
  const user = await member();
  if (!user) {
    return { ok: false, error: SIGN_IN };
  }
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Escolha o motivo da denúncia." };
  }
  const { commentId, reason } = parsed.data;
  const limited = await limitReached("comment-report", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  try {
    const comment = await db().projectComment.findUnique({
      where: { id: commentId },
      select: stored,
    });
    if (!canReact(comment, user.id)) {
      return {
        ok: false,
        error: comment?.authorId === user.id ? "Não pode denunciar o seu comentário." : GONE,
      };
    }
    await db().commentReport.upsert({
      where: { commentId_reporterId: { commentId, reporterId: user.id } },
      create: { commentId, reporterId: user.id, reason },
      update: {},
    });
    const project = await db().project.findFirst({
      where: { comments: { some: { id: commentId } } },
      select: { name: true },
    });
    await commentReported(commentId, project?.name ?? "um projecto", user.id);
  } catch (error) {
    console.error("Could not record the report", error);
    return { ok: false, error: FAILED };
  }
  return { ok: true };
}

/** Saves whether the person wants emails about comments and about replies. */
export async function updateNotifications(input: unknown): Promise<CommentResult> {
  const user = await member();
  if (!user) {
    return { ok: false, error: SIGN_IN };
  }
  const value = input as { comments?: unknown; replies?: unknown } | null;
  if (typeof value?.comments !== "boolean" || typeof value.replies !== "boolean") {
    return { ok: false, error: FAILED };
  }
  try {
    await db().profile.update({
      where: { userId: user.id },
      data: { notifyComments: value.comments, notifyReplies: value.replies },
    });
  } catch (error) {
    console.error("Could not save the notification preferences", error);
    return { ok: false, error: FAILED };
  }
  return { ok: true };
}
