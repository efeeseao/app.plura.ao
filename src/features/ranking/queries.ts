import "server-only";

import { io } from "next/cache";

import { closeDueWeeks } from "@/features/ranking/store";
import { weekFromKey } from "@/features/ranking/week";
import { db } from "@/lib/db";
import { paginate, slicePage } from "@/lib/pagination";
import {
  type ProjectBadgeAward,
  projectBadgeCatalog,
  projectBadgeKeySchema,
  type ProjectBadgeMark,
} from "@/lib/project-badges";

/**
 * Closes any week that has ended, without ever failing the page that asked:
 * a visitor must not pay for a close that went wrong.
 */
export async function ensureWeeksClosed(): Promise<void> {
  await io();
  try {
    await closeDueWeeks();
  } catch (error) {
    console.error("Could not close the ranking week", error);
  }
}

export interface ClosedEntry {
  rank: number;
  name: string;
  tagline: string | null;
  /** The announcement that ranked, as it was called at the close. Empty in the oldest records. */
  title: string;
  kind: string;
  /** The supports the announcement had when the week ended. */
  score: number;
  /** The project's page, when it is still public. */
  href: string | null;
  logoUrl: string | null;
}

/** A closed week exactly as it ended, or null when that week is not closed. */
export async function closedRanking(key: string, page = 1, size?: number) {
  await io();
  const week = weekFromKey(key);
  if (!week) {
    return null;
  }
  const database = db();
  const where = { weekKey: key };
  const [row, result] = await Promise.all([
    database.rankingWeek.findUnique({ where: { key }, select: { closedAt: true } }),
    paginate(
      page,
      () => database.rankingEntry.count({ where }),
      (window) =>
        database.rankingEntry.findMany({
          ...window,
          where,
          orderBy: { rank: "asc" },
          select: {
            rank: true,
            projectName: true,
            tagline: true,
            announcementTitle: true,
            announcementKind: true,
            score: true,
            project: { select: { slug: true, status: true, logoUrl: true } },
          },
        }),
      size,
    ),
  ]);
  if (!row) {
    return null;
  }
  const { items, ...pagination } = result;
  return {
    week,
    closedAt: row.closedAt,
    ...pagination,
    entries: items.map((entry): ClosedEntry => {
      const live = entry.project?.status === "published" ? entry.project : null;
      return {
        rank: entry.rank,
        name: entry.projectName,
        tagline: entry.tagline,
        title: entry.announcementTitle,
        kind: entry.announcementKind,
        score: entry.score,
        href: live?.slug ? `/projectos/${live.slug}` : null,
        logoUrl: live?.logoUrl ?? null,
      };
    }),
  };
}

/** The closed weeks that ranked someone, newest first, each with its winner. */
export async function closedWeeks(page: number) {
  await io();
  const table = db().rankingWeek;
  const where = { entries: { some: {} } };
  const result = await paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        orderBy: [{ endsAt: "desc" }, { key: "desc" }],
        select: {
          key: true,
          _count: { select: { entries: true } },
          entries: { where: { rank: 1 }, select: { projectName: true } },
        },
      }),
  );
  return {
    ...result,
    items: result.items.flatMap((row) => {
      const week = weekFromKey(row.key);
      return week
        ? [{ week, entries: row._count.entries, winner: row.entries[0]?.projectName ?? null }]
        : [];
    }),
  };
}

/** The first three of the last week that ranked someone, for the home page. */
export async function lastWinners() {
  await io();
  const row = await db().rankingWeek.findFirst({
    where: { entries: { some: {} } },
    orderBy: { endsAt: "desc" },
    select: { key: true },
  });
  const ranking = row ? await closedRanking(row.key, 1, 3) : null;
  return ranking ? { week: ranking.week, entries: ranking.entries } : null;
}

/** Every closed week's address, for the sitemap. */
export async function closedWeekKeys() {
  const rows = await db().rankingWeek.findMany({
    where: { entries: { some: {} } },
    select: { key: true, closedAt: true },
  });
  return rows;
}

/** A project's badges, the most important first. */
export async function badgesOf(
  project: { id: string; name: string; logoUrl: string | null },
  page: number,
) {
  const rows = await db().projectBadge.findMany({
    where: { projectId: project.id },
    orderBy: [{ awardedAt: "desc" }, { id: "desc" }],
    select: { badgeKey: true, period: true, rank: true },
  });
  const awards = rows
    .flatMap<ProjectBadgeAward>((row) => {
      const key = projectBadgeKeySchema.safeParse(row.badgeKey).data;
      return key
        ? [
            {
              key,
              period: row.period === "" ? null : row.period,
              rank: row.rank,
              project: { name: project.name, logoUrl: project.logoUrl },
            },
          ]
        : [];
    })
    .sort((a, b) => projectBadgeCatalog[a.key].sortOrder - projectBadgeCatalog[b.key].sortOrder);
  return slicePage(awards, page);
}

/** The first award in each project's achievement order, for its logo. */
export async function leadingProjectBadges(ids: string[]) {
  const leading = new Map<string, ProjectBadgeMark>();
  if (ids.length === 0) return leading;

  const rows = await db().projectBadge.findMany({
    where: { projectId: { in: ids } },
    orderBy: [{ awardedAt: "desc" }, { id: "desc" }],
    select: { projectId: true, badgeKey: true, period: true, rank: true },
  });
  for (const row of rows) {
    const key = projectBadgeKeySchema.safeParse(row.badgeKey).data;
    if (!key) continue;

    const current = leading.get(row.projectId);
    if (
      !current ||
      projectBadgeCatalog[key].sortOrder < projectBadgeCatalog[current.key].sortOrder
    ) {
      leading.set(row.projectId, { key, period: row.period || null, rank: row.rank });
    }
  }
  return leading;
}
