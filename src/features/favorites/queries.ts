import "server-only";

import { arrange, categoryCounts, type FavoriteParams } from "@/features/favorites/rules";
import { db } from "@/lib/db";
import { slicePage } from "@/lib/pagination";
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
export async function listFavorites(userId: string, params: FavoriteParams, page: number) {
  const table = db().favorite;
  const where = { userId, project: { status: "published" } };
  const [keys, unavailable] = await Promise.all([
    table.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { projectId: "asc" }],
      select: {
        createdAt: true,
        project: { select: { id: true, name: true, mainCategory: true } },
      },
    }),
    table.count({ where: { userId, project: { status: { not: "published" } } } }),
  ]);
  const saved = keys.map((row) => ({ ...row.project, savedAt: row.createdAt }));
  const categories = categoryCounts(saved);
  const result = slicePage(arrange(saved, params), page);
  const rows = await table.findMany({
    where: { ...where, projectId: { in: result.items.map(({ id }) => id) } },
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
          upvotes: true,
          commentCount: true,
        },
      },
    },
  });
  const byId = new Map(
    rows.map((row) => [row.project.id, { ...row.project, savedAt: row.createdAt }]),
  );
  const { items, ...pagination } = result;
  return {
    ...pagination,
    items: items.flatMap(({ id }) => byId.get(id) ?? []),
    available: saved.length,
    unavailable,
    categories,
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
