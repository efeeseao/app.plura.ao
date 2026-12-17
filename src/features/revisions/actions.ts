"use server";

import { refresh } from "next/cache";

import { needsReview } from "@/features/admin/rules";
import { accountIsHidden, HIDDEN_ACCOUNT_REFUSAL } from "@/features/admin/sanctions";
import { reviewIsOn } from "@/features/admin/settings";
import { UNKNOWN_ERROR } from "@/features/auth/errors";
import { limitReached } from "@/features/auth/limiter";
import { revisionQueued } from "@/features/notifications/events";
import { toValues } from "@/features/projects/queries";
import { fieldStep, type ProjectField, publishSchema } from "@/features/projects/schema";
import { hasChanges, isEditable, readChanges } from "@/features/revisions/rules";
import { applyRevision } from "@/features/revisions/store";
import { db, patientTransaction } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/session";

export interface RevisionState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** The step of the form with the first problem. */
  step?: number;
  /** What became of the proposal: waiting for the team, public already, or gone. */
  outcome?: "pending" | "applied" | "draft" | "discarded";
}

const NOT_YOURS = "Este projecto não existe ou não é seu.";

async function ownRevision(projectId: unknown) {
  const user = await requireOnboardedUser();
  const project =
    typeof projectId === "string"
      ? await db().project.findFirst({
          where: { id: projectId, ownerId: user.id },
          include: { revision: true },
        })
      : null;
  return { user, project };
}

/**
 * Sends the changes to a published project. They wait for the team, unless
 * review is off or the owner is trusted: then they are public at once.
 */
export async function submitRevision(projectId: string): Promise<RevisionState> {
  const { user, project } = await ownRevision(projectId);
  if (!project) {
    return { error: NOT_YOURS };
  }
  const revision = project.revision;
  if (project.status !== "published" || !revision) {
    return { error: "Não há alterações por enviar." };
  }
  if (!isEditable(revision.status)) {
    return { error: "Estas alterações já foram enviadas." };
  }
  const changes = readChanges(revision.changes);
  if (!hasChanges(changes)) {
    return { error: "Não há alterações por enviar." };
  }
  // The page as it would be: it has to be as complete as a new project.
  const parsed = publishSchema.safeParse(toValues({ ...project, ...changes }));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      fieldErrors[field] ??= issue.message;
    }
    const steps = Object.keys(fieldErrors).map((field) => fieldStep[field as ProjectField]);
    return {
      fieldErrors,
      step: Math.min(...steps),
      error: "Faltam respostas para enviar as alterações. Estão assinaladas no formulário.",
    };
  }
  const limited = await limitReached("revision-submit", user.email);
  if (limited) {
    return { error: limited };
  }
  if (await accountIsHidden(user.id)) {
    return { error: HIDDEN_ACCOUNT_REFUSAL };
  }

  try {
    const [reviewOn, owner] = await Promise.all([
      reviewIsOn(),
      db().user.findUnique({ where: { id: user.id }, select: { trusted: true } }),
    ]);
    if (!needsReview(reviewOn, owner?.trusted ?? false)) {
      await db().$transaction(async (tx) => {
        await applyRevision(tx, project, changes);
      }, patientTransaction);
      refresh();
      return { outcome: "applied" };
    }
    await db().projectRevision.update({
      where: { id: revision.id },
      data: { status: "pending", note: null, sentAt: new Date() },
    });
  } catch (error) {
    console.error("Could not send the changes to a project", error);
    return { error: UNKNOWN_ERROR };
  }
  await revisionQueued({ name: project.name }, user.id);
  refresh();
  return { outcome: "pending" };
}

/** Takes the changes back from the team, so the owner can go on editing them. */
export async function cancelRevision(projectId: string): Promise<RevisionState> {
  const { project } = await ownRevision(projectId);
  if (!project) {
    return { error: NOT_YOURS };
  }
  // Only while it waits: a proposal the team has just decided is not touched.
  const { count } = await db().projectRevision.updateMany({
    where: { projectId: project.id, status: "pending" },
    data: { status: "draft", sentAt: null },
  });
  if (count === 0) {
    return { error: "Estas alterações já não estão em revisão." };
  }
  refresh();
  return { outcome: "draft" };
}

/** Throws the changes away. The published page was never touched. */
export async function discardRevision(projectId: string): Promise<RevisionState> {
  const { project } = await ownRevision(projectId);
  if (!project) {
    return { error: NOT_YOURS };
  }
  await db().projectRevision.deleteMany({
    where: { projectId: project.id, status: { in: ["draft", "rejected"] } },
  });
  refresh();
  return { outcome: "discarded" };
}
