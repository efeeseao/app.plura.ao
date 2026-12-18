import { projectReviewCutoff } from "@/features/projects/freshness";
import type { Prisma } from "@/generated/prisma/client";
import { db, patientTransaction } from "@/lib/db";

export async function remindProjectOwners(now = new Date()): Promise<number> {
  const cutoff = projectReviewCutoff(now);
  const due = {
    status: "published",
    detailsReminderAt: null,
    owner: { bannedAt: null, hiddenAt: null },
    OR: [
      { detailsCheckedAt: { lte: cutoff } },
      { detailsCheckedAt: null, publishedAt: { lte: cutoff } },
    ],
  } satisfies Prisma.ProjectWhereInput;
  const projects = await db().project.findMany({
    where: due,
    orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
    take: 50,
    select: { id: true, ownerId: true, name: true },
  });

  let reminded = 0;
  for (const project of projects) {
    const sent = await db().$transaction(async (tx) => {
      const claimed = await tx.project.updateMany({
        where: { ...due, id: project.id, ownerId: project.ownerId },
        data: { detailsReminderAt: now },
      });
      if (claimed.count === 0) {
        return false;
      }
      await tx.notification.create({
        data: {
          userId: project.ownerId,
          kind: "project-reminder",
          text: `Os dados do projecto ${project.name} ainda estão actualizados? Confirme-os ou faça as alterações necessárias.`,
          href: `/publicar/${project.id}#confirmar-dados`,
        },
      });
      return true;
    }, patientTransaction);
    if (sent) {
      reminded += 1;
    }
  }
  return reminded;
}
