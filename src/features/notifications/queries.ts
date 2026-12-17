import "server-only";

import { BELL_SIZE, kindOf, PAGE_SIZE, timeAgo } from "@/features/notifications/rules";
import { db } from "@/lib/db";

const select = { id: true, kind: true, text: true, readAt: true, updatedAt: true } as const;

function view(
  rows: { id: string; kind: string; text: string; readAt: Date | null; updatedAt: Date }[],
) {
  const now = new Date();
  return rows.map((row) => ({
    id: row.id,
    kind: kindOf(row.kind),
    text: row.text,
    unread: row.readAt === null,
    when: timeAgo(row.updatedAt, now),
  }));
}

export type NotificationView = ReturnType<typeof view>[number];

/** What the bell shows: how many are unread, and the latest few. */
export async function bellFor(userId: string) {
  const [unread, latest] = await Promise.all([
    db().notification.count({ where: { userId, readAt: null } }),
    db().notification.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: BELL_SIZE,
      select,
    }),
  ]);
  return { unread, latest: view(latest) };
}

/** Everything behind the bell, newest first. */
export async function listNotifications(userId: string) {
  const [unread, rows] = await Promise.all([
    db().notification.count({ where: { userId, readAt: null } }),
    db().notification.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: PAGE_SIZE,
      select,
    }),
  ]);
  return { unread, items: view(rows) };
}
