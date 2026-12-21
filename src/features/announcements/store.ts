import "server-only";

import { supportRefusal } from "@/features/announcements/rules";
import { weekOf } from "@/features/ranking/week";
import { db, patientTransaction } from "@/lib/db";

type Tx = Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0];

export const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

/** Sets an announcement's count to the supports that are valid, from the rows themselves. */
export async function recountSupports(tx: Tx, announcementId: string): Promise<number> {
  const supportCount = await tx.announcementSupport.count({
    where: { announcementId, valid: true },
  });
  await tx.announcement.update({ where: { id: announcementId }, data: { supportCount } });
  return supportCount;
}

/**
 * What makes an announcement public, as data for a create or an update. It
 * competes in the week it becomes public in, whenever it was sent.
 */
export function publication(now: Date) {
  return {
    status: "published",
    publishedAt: now,
    weekKey: weekOf(now).key,
    reviewNote: null,
  } as const;
}

export type SupportResult =
  { ok: true; supported: boolean; count: number } | { ok: false; error: string };

/**
 * Gives or takes back one person's support, then recounts. The rules are
 * checked here, in the same transaction, whatever the page showed.
 */
export async function applySupport(
  userId: string,
  announcementId: string,
  supported: boolean,
  now = new Date(),
): Promise<SupportResult> {
  return db().$transaction(async (tx): Promise<SupportResult> => {
    const announcement = await tx.announcement.findUnique({
      where: { id: announcementId },
      select: {
        status: true,
        weekKey: true,
        project: {
          select: {
            status: true,
            ownerId: true,
            credits: { where: { status: "accepted" }, select: { userId: true } },
          },
        },
      },
    });
    const refusal = supportRefusal(
      announcement && {
        ...announcement,
        project: {
          ...announcement.project,
          creditedIds: announcement.project.credits.map((credit) => credit.userId),
        },
      },
      userId,
      weekOf(now).key,
    );
    if (refusal) {
      return { ok: false, error: refusal };
    }
    if (supported) {
      const support = await tx.announcementSupport.upsert({
        where: { announcementId_userId: { announcementId, userId } },
        create: { announcementId, userId },
        // A support the team invalidated stays invalid when given again.
        update: {},
        select: { valid: true },
      });
      if (!support.valid) {
        return { ok: false, error: "Este apoio foi invalidado pela equipa." };
      }
    } else {
      await tx.announcementSupport.deleteMany({ where: { announcementId, userId, valid: true } });
    }
    const count = await recountSupports(tx, announcementId);
    return { ok: true, supported, count };
  }, patientTransaction);
}
