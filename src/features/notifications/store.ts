import "server-only";

import { KEEP_READ_DAYS, type NotificationKind } from "@/features/notifications/rules";
import { db } from "@/lib/db";

interface Notice {
  kind: NotificationKind;
  text: string;
  href: string;
}

/**
 * Leaves a notification for each person. It never throws: what the person
 * did is already saved, and a bell that failed to ring must not undo it.
 */
export async function notify(userIds: string[], notice: Notice): Promise<void> {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) {
    return;
  }
  try {
    await db().notification.createMany({
      data: unique.map((userId) => ({ userId, ...notice })),
    });
    await prune(unique);
  } catch (error) {
    console.error("Could not leave a notification", error);
  }
}

interface GroupedNotice {
  kind: NotificationKind;
  href: string;
  /** What ties the events together, such as the project that was voted for. */
  groupKey: string;
  /** How many events there have been since the given moment, counted from the records. */
  countSince: (since: Date) => Promise<number>;
  text: (count: number) => string;
}

/**
 * For events that add up. While the person has not read the notification,
 * the next event updates its count instead of adding a line to the list.
 */
export async function notifyGrouped(userIds: string[], notice: GroupedNotice): Promise<void> {
  try {
    for (const userId of new Set(userIds)) {
      const open = await db().notification.findFirst({
        where: { userId, groupKey: notice.groupKey, readAt: null },
        select: { id: true, createdAt: true },
      });
      if (open) {
        // Counted again from the records, so one person changing their mind is not two events.
        const count = Math.max(1, await notice.countSince(open.createdAt));
        await db().notification.update({
          where: { id: open.id },
          data: { count, text: notice.text(count), updatedAt: new Date() },
        });
      } else {
        await db().notification.create({
          data: {
            userId,
            kind: notice.kind,
            href: notice.href,
            groupKey: notice.groupKey,
            text: notice.text(1),
          },
        });
      }
    }
  } catch (error) {
    console.error("Could not leave a grouped notification", error);
  }
}

/** The team: everyone who moderates or administers and can still sign in. */
export async function staffIds(except?: string): Promise<string[]> {
  const staff = await db().user.findMany({
    where: { role: { in: ["moderator", "admin"] }, bannedAt: null },
    select: { id: true },
  });
  return staff.map((person) => person.id).filter((id) => id !== except);
}

/** Read notifications are dropped after a while. Unread ones are kept until read. */
async function prune(userIds: string[]) {
  const before = new Date(Date.now() - KEEP_READ_DAYS * 86_400_000);
  await db().notification.deleteMany({
    where: { userId: { in: userIds }, readAt: { lt: before } },
  });
}
