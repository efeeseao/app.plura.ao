import "server-only";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/** Which of these projects the person looking has saved, in one query for a whole list. */
export async function savedAmong(projectIds: string[]): Promise<Set<string>> {
  const viewer = await getCurrentUser();
  if (!viewer || projectIds.length === 0) {
    return new Set();
  }
  const rows = await db().favorite.findMany({
    where: { userId: viewer.id, projectId: { in: projectIds } },
    select: { projectId: true },
  });
  return new Set(rows.map((row) => row.projectId));
}

/**
 * Everything someone saved that is public now, and how many saved projects
 * are out of sight. Those stay on the list and come back if the project does.
 */
export async function listFavorites(userId: string) {
  const [rows, total] = await Promise.all([
    db().favorite.findMany({
      where: { userId, project: { status: "published" } },
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        createdAt: true,
        project: {
          select: {
            id: true,
            slug: true,
            name: true,
            tagline: true,
            logoUrl: true,
            mainCategory: true,
            stage: true,
            ownerId: true,
            score: true,
            commentCount: true,
          },
        },
      },
    }),
    db().favorite.count({ where: { userId } }),
  ]);
  return {
    projects: rows.map((row) => ({ ...row.project, savedAt: row.createdAt })),
    unavailable: Math.max(0, total - rows.length),
  };
}

/** How many people saved a project: in the last 7 days, the last 30, and in all. Never who. */
export async function favoriteTotals(projectId: string) {
  const now = Date.now();
  const since = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000);
  const [week, month, total] = await Promise.all([
    db().favorite.count({ where: { projectId, createdAt: { gte: since(7) } } }),
    db().favorite.count({ where: { projectId, createdAt: { gte: since(30) } } }),
    db().favorite.count({ where: { projectId } }),
  ]);
  return { week, month, total };
}
