import "server-only";

import { io } from "next/cache";

import { shuffled } from "@/features/featured/rules";
import { rowSelect } from "@/features/projects/queries";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";

const running = (now: Date) => ({
  status: "approved",
  startsAt: { lte: now },
  endsAt: { gt: now },
});

/**
 * The projects in the featured spaces at this instant, in a different order
 * from visit to visit so that none of them owns the first place.
 */
export async function runningFeatured(options: { category?: string; take: number }) {
  await io();
  const now = new Date();
  const rows = await db().feature.findMany({
    where: {
      ...running(now),
      project: {
        status: "published",
        ...(options.category ? { mainCategory: options.category } : {}),
      },
    },
    take: 24,
    select: { id: true, endsAt: true, project: { select: rowSelect } },
  });
  return shuffled(rows, Math.random).slice(0, options.take);
}

export type FeaturedView = Awaited<ReturnType<typeof runningFeatured>>[number];

/** The feature a project is in right now, if any. */
export async function runningFeatureOf(projectId: string) {
  await io();
  return db().feature.findFirst({
    where: { projectId, ...running(new Date()) },
    select: { id: true, endsAt: true },
  });
}

/** Which of these projects are in the featured spaces right now. */
export async function featuredAmong(projectIds: string[]): Promise<Set<string>> {
  if (projectIds.length === 0) {
    return new Set();
  }
  await io();
  const rows = await db().feature.findMany({
    where: { projectId: { in: projectIds }, ...running(new Date()) },
    select: { projectId: true },
  });
  return new Set(rows.map((row) => row.projectId));
}

/** Everything an owner asked for or was given for a project, newest first. */
export async function featuresOf(projectId: string, page: number, countedBefore?: Date) {
  const table = db().feature;
  const where = countedBefore
    ? { projectId, status: "approved", startsAt: { lte: countedBefore }, endsAt: { not: null } }
    : { projectId };
  return paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      }),
  );
}

/** How many people saw and clicked each of these, in all. */
export async function reachOfTargets(
  targetIds: string[],
): Promise<Map<string, { views: number; clicks: number }>> {
  const reach = new Map<string, { views: number; clicks: number }>();
  if (targetIds.length === 0) {
    return reach;
  }
  const rows = await db().promotionHit.groupBy({
    by: ["targetId", "kind"],
    where: { targetId: { in: targetIds } },
    _count: { _all: true },
  });
  for (const row of rows) {
    const entry = reach.get(row.targetId) ?? { views: 0, clicks: 0 };
    entry[row.kind === "click" ? "clicks" : "views"] = row._count._all;
    reach.set(row.targetId, entry);
  }
  return reach;
}

const adminSelect = {
  id: true,
  status: true,
  days: true,
  note: true,
  reviewNote: true,
  startsAt: true,
  endsAt: true,
  requestedAt: true,
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      owner: { select: { name: true, email: true } },
    },
  },
} as const;

/** What the team manages: the requests waiting, what is on air or scheduled, and what ended. */
export async function adminFeatures(
  now: Date,
  pages: { requests: number; live: number; past: number },
) {
  const features = db().feature;
  const requestsWhere = { status: "requested" };
  const liveWhere = { status: "approved", endsAt: { gt: now } };
  const pastWhere = { status: "approved", endsAt: { lte: now } };
  const [requests, live, past] = await Promise.all([
    paginate(
      pages.requests,
      () => features.count({ where: requestsWhere }),
      (window) =>
        features.findMany({
          ...window,
          where: requestsWhere,
          orderBy: [{ requestedAt: "asc" }, { id: "asc" }],
          select: adminSelect,
        }),
    ),
    paginate(
      pages.live,
      () => features.count({ where: liveWhere }),
      (window) =>
        features.findMany({
          ...window,
          where: liveWhere,
          orderBy: [{ startsAt: "asc" }, { id: "asc" }],
          select: adminSelect,
        }),
    ),
    paginate(
      pages.past,
      () => features.count({ where: pastWhere }),
      (window) =>
        features.findMany({
          ...window,
          where: pastWhere,
          orderBy: [{ endsAt: "desc" }, { id: "desc" }],
          select: adminSelect,
        }),
    ),
  ]);
  return { requests, live, past };
}

export type AdminFeature = Awaited<ReturnType<typeof adminFeatures>>["requests"]["items"][number];
