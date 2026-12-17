import "server-only";

import { recountComments } from "@/features/comments/store";
import { db } from "@/lib/db";

type Tx = Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0];

/** What the owner reads on a project that went out of sight with their account. */
export const HIDDEN_WITH_ACCOUNT_NOTE =
  "A conta responsável por este projecto foi ocultada pela equipa da Plura.";

/** What a person with a hidden account is told when they try to publish or comment. */
export const HIDDEN_ACCOUNT_REFUSAL =
  "A sua conta está oculta pela equipa da Plura. Enquanto estiver, não pode publicar nem comentar.";

export async function accountIsHidden(userId: string): Promise<boolean> {
  const person = await db().user.findUnique({ where: { id: userId }, select: { hiddenAt: true } });
  return Boolean(person?.hiddenAt);
}

/**
 * Takes out of sight what a hidden account has in public: the projects it is
 * responsible for and the comments it wrote. Each one is marked, so that only
 * these come back with the account. What the team had hidden one by one
 * before is not marked, and stays hidden.
 */
export async function hideContentOf(tx: Tx, userId: string) {
  const projects = await tx.project.updateMany({
    where: { ownerId: userId, status: "published" },
    data: { status: "hidden", hiddenWithOwner: true, reviewNote: HIDDEN_WITH_ACCOUNT_NOTE },
  });
  const written = await tx.projectComment.findMany({
    where: { authorId: userId, status: "visible", deletedAt: null },
    select: { id: true, projectId: true },
  });
  await tx.projectComment.updateMany({
    where: { id: { in: written.map((comment) => comment.id) } },
    data: { status: "hidden", hiddenWithAuthor: true },
  });
  for (const projectId of new Set(written.map((comment) => comment.projectId))) {
    await recountComments(tx, projectId);
  }
  return { projects: projects.count, comments: written.length };
}

/** Brings back what went out of sight with the account, and nothing else. */
export async function showContentOf(tx: Tx, userId: string) {
  const projects = await tx.project.updateMany({
    where: { ownerId: userId, status: "hidden", hiddenWithOwner: true },
    data: { status: "published", hiddenWithOwner: false, reviewNote: null },
  });
  const written = await tx.projectComment.findMany({
    where: { authorId: userId, status: "hidden", hiddenWithAuthor: true },
    select: { id: true, projectId: true },
  });
  await tx.projectComment.updateMany({
    where: { id: { in: written.map((comment) => comment.id) } },
    data: { status: "visible", hiddenWithAuthor: false },
  });
  for (const projectId of new Set(written.map((comment) => comment.projectId))) {
    await recountComments(tx, projectId);
  }
  return { projects: projects.count, comments: written.length };
}

/** "2 projectos e 5 comentários", for the message the team reads after deciding. */
export function contentSummary(content: { projects: number; comments: number }): string {
  const projects = content.projects === 1 ? "1 projecto" : `${content.projects} projectos`;
  const comments = content.comments === 1 ? "1 comentário" : `${content.comments} comentários`;
  return `${projects} e ${comments}`;
}
