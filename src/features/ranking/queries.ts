import "server-only";

import { io } from "next/cache";

import { rowSelect } from "@/features/projects/queries";
import { compareCandidates } from "@/features/ranking/rules";
import { closeDueWeeks } from "@/features/ranking/store";
import { type Week, weekFromKey, weekOf } from "@/features/ranking/week";
import { db } from "@/lib/db";
import {
  type ProjectBadgeAward,
  projectBadgeCatalog,
  projectBadgeKeySchema,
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

/** The week in progress: the projects published in it, in today's order. */
export async function liveRanking(take = 50) {
  await io();
  const week = weekOf(new Date());
  const projects = await db().project.findMany({
    where: { status: "published", publishedAt: { gte: week.start, lt: week.end } },
    select: rowSelect,
  });
  const order = projects
    .sort((a, b) =>
      compareCandidates(
        { ...a, publishedAt: a.publishedAt ?? week.start },
        { ...b, publishedAt: b.publishedAt ?? week.start },
      ),
    )
    .slice(0, take);
  return { week, projects: order };
}

export interface ClosedEntry {
  rank: number;
  name: string;
  tagline: string | null;
  score: number;
  upvotes: number;
  downvotes: number;
  /** The project's page, when it is still public. */
  href: string | null;
  logoUrl: string | null;
}

/** A closed week exactly as it ended, or null when that week is not closed. */
export async function closedRanking(
  key: string,
): Promise<{ week: Week; closedAt: Date; entries: ClosedEntry[] } | null> {
  await io();
  const week = weekFromKey(key);
  if (!week) {
    return null;
  }
  const row = await db().rankingWeek.findUnique({
    where: { key },
    select: {
      closedAt: true,
      entries: {
        orderBy: { rank: "asc" },
        select: {
          rank: true,
          projectName: true,
          tagline: true,
          score: true,
          upvotes: true,
          downvotes: true,
          project: { select: { slug: true, status: true, logoUrl: true } },
        },
      },
    },
  });
  if (!row) {
    return null;
  }
  return {
    week,
    closedAt: row.closedAt,
    entries: row.entries.map((entry) => {
      // The record keeps the name; the link and the logo only while the project is public.
      const live = entry.project?.status === "published" ? entry.project : null;
      return {
        rank: entry.rank,
        name: entry.projectName,
        tagline: entry.tagline,
        score: entry.score,
        upvotes: entry.upvotes,
        downvotes: entry.downvotes,
        href: live?.slug ? `/projectos/${live.slug}` : null,
        logoUrl: live?.logoUrl ?? null,
      };
    }),
  };
}

/** The closed weeks that ranked someone, newest first, each with its winner. */
export async function closedWeeks(take = 52) {
  await io();
  const rows = await db().rankingWeek.findMany({
    where: { entries: { some: {} } },
    orderBy: { endsAt: "desc" },
    take,
    select: {
      key: true,
      _count: { select: { entries: true } },
      entries: { where: { rank: 1 }, select: { projectName: true } },
    },
  });
  return rows.flatMap((row) => {
    const week = weekFromKey(row.key);
    return week
      ? [{ week, entries: row._count.entries, winner: row.entries[0]?.projectName ?? null }]
      : [];
  });
}

/** The first three of the last week that ranked someone, for the home page. */
export async function lastWinners() {
  await io();
  const row = await db().rankingWeek.findFirst({
    where: { entries: { some: {} } },
    orderBy: { endsAt: "desc" },
    select: { key: true },
  });
  const ranking = row ? await closedRanking(row.key) : null;
  return ranking ? { week: ranking.week, entries: ranking.entries.slice(0, 3) } : null;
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
export async function badgesOf(project: {
  id: string;
  name: string;
  logoUrl: string | null;
}): Promise<ProjectBadgeAward[]> {
  const rows = await db().projectBadge.findMany({
    where: { projectId: project.id },
    orderBy: { awardedAt: "desc" },
    select: { badgeKey: true, period: true, rank: true },
  });
  return rows
    .flatMap((row) => {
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
}
