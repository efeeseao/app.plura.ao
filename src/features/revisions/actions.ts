"use server";

import { refresh } from "next/cache";

import { needsReview } from "@/features/admin/rules";
import { accountIsHidden, HIDDEN_ACCOUNT_REFUSAL } from "@/features/admin/sanctions";
import { reviewIsOn } from "@/features/admin/settings";
import { UNKNOWN_ERROR } from "@/features/auth/errors";
import { limitReached } from "@/features/auth/limiter";
import { revisionQueued } from "@/features/notifications/events";
import { lockProject } from "@/features/projects/locking";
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
    const stale = { error: "O projecto ou a proposta mudou. Actualize a página antes de enviar." };
    if (!needsReview(reviewOn, owner?.trusted ?? false)) {
      const applied = await db().$transaction(
        (tx) => applyRevision(tx, project, revision, changes),
        patientTransaction,
      );
      if (!applied) {
        return stale;
      }
      refresh();
      return { outcome: "applied" };
    }
    const queued = await db().$transaction(async (tx) => {
      await lockProject(tx, project.id);
      const current = await tx.project.findFirst({
        where: {
          id: project.id,
          ownerId: user.id,
          status: "published",
          updatedAt: project.updatedAt,
        },
        select: { id: true },
      });
      if (!current) {
        return false;
      }
      const { count } = await tx.projectRevision.updateMany({
        where: { id: revision.id, status: revision.status, updatedAt: revision.updatedAt },
        data: { status: "pending", note: null, sentAt: new Date() },
      });
      return count > 0;
    }, patientTransaction);
    if (!queued) {
      return stale;
    }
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
  if (!project?.revision) {
    return { error: NOT_YOURS };
  }
  // Only while it waits: a proposal the team has just decided is not touched.
  const { count } = await db().projectRevision.updateMany({
    where: { id: project.revision.id, updatedAt: project.revision.updatedAt, status: "pending" },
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
  if (project.revision) {
    const { count } = await db().projectRevision.deleteMany({
      where: {
        id: project.revision.id,
        updatedAt: project.revision.updatedAt,
        status: { in: ["draft", "rejected"] },
      },
    });
    if (count === 0) {
      return { error: "A proposta mudou. Actualize a página antes de descartar." };
    }
  }
  refresh();
  return { outcome: "discarded" };
}
