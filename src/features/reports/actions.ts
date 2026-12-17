"use server";

import { limitReached } from "@/features/auth/limiter";
import { targetReported } from "@/features/notifications/events";
import { reportRefusal, reportSchema, type ReportTarget } from "@/features/reports/rules";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export type ReportResult = { ok: true } | { ok: false; error: string };

const FAILED = "Não foi possível enviar a denúncia. Tente outra vez.";

/** What is being reported, as far as the rules need to know it. */
async function findTarget(targetType: ReportTarget, targetId: string) {
  if (targetType === "project") {
    const project = await db().project.findUnique({
      where: { id: targetId },
      select: {
        name: true,
        status: true,
        ownerId: true,
        credits: { where: { status: "accepted" }, select: { userId: true } },
      },
    });
    return (
      project && {
        label: project.name,
        visible: project.status === "published",
        ownerIds: [project.ownerId, ...project.credits.map((credit) => credit.userId)],
      }
    );
  }
  const person = await db().user.findUnique({
    where: { id: targetId },
    select: { name: true, hiddenAt: true, bannedAt: true, profile: { select: { userId: true } } },
  });
  return (
    person && {
      label: person.name,
      visible: Boolean(person.profile) && !person.hiddenAt && !person.bannedAt,
      ownerIds: [targetId],
    }
  );
}

/** Tells the team a project or a profile breaks the rules. Once per person and target. */
export async function sendReport(input: unknown): Promise<ReportResult> {
  const user = await getCurrentUser();
  if (!user?.onboarded) {
    return { ok: false, error: "Entre na sua conta para denunciar." };
  }
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? FAILED };
  }
  const { targetType, targetId, reason, note } = parsed.data;
  const limited = await limitReached("report-create", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  try {
    const target = await findTarget(targetType, targetId);
    const refusal = reportRefusal(user.id, target);
    if (refusal || !target) {
      return { ok: false, error: refusal ?? FAILED };
    }
    await db().report.upsert({
      where: { targetType_targetId_reporterId: { targetType, targetId, reporterId: user.id } },
      create: { targetType, targetId, reporterId: user.id, reason, note: note ?? null },
      // A second report from the same person changes nothing: one each.
      update: {},
    });
    await targetReported(targetType, targetId, target.label, user.id);
  } catch (error) {
    console.error("Could not record the report", error);
    return { ok: false, error: FAILED };
  }
  return { ok: true };
}
