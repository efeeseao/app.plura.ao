import "server-only";

import { io } from "next/cache";

import type { AnnouncementKind } from "@/features/announcements/rules";
import { weekOf } from "@/features/ranking/week";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";
import { getCurrentUser } from "@/lib/session";

const viewSelect = {
  id: true,
  kind: true,
  title: true,
  body: true,
  weekKey: true,
  supportCount: true,
  publishedAt: true,
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      ownerId: true,
      credits: { where: { status: "accepted" }, select: { userId: true } },
    },
  },
} as const;

/** What the public may read: published, on a project that is public too. */
const isPublic = { status: "published", project: { status: "published" } } as const;

export type AnnouncementView = Awaited<ReturnType<typeof recentAnnouncements>>["items"][number];

const rankingOrder = [
  { supportCount: "desc" },
  { publishedAt: { sort: "asc", nulls: "first" } },
  { id: "asc" },
] as const;

export async function weekAnnouncements(take: number) {
  await io();
  const week = weekOf(new Date());
  const announcements = await db().announcement.findMany({
    where: { ...isPublic, weekKey: week.key },
    orderBy: [...rankingOrder],
    select: viewSelect,
    take,
  });
  return { week, announcements };
}

export async function weekAnnouncementPage(page: number) {
  await io();
  const week = weekOf(new Date());
  const table = db().announcement;
  const where = { ...isPublic, weekKey: week.key };
  const ranking = await paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({ ...window, where, select: viewSelect, orderBy: [...rankingOrder] }),
  );
  return { week, ranking };
}

async function announcementPage(
  page: number,
  where: { projectId?: string; kind?: AnnouncementKind },
) {
  const table = db().announcement;
  const publicWhere = { ...isPublic, ...where };
  return paginate(
    page,
    () => table.count({ where: publicWhere }),
    (window) =>
      table.findMany({
        ...window,
        where: publicWhere,
        select: viewSelect,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      }),
  );
}

/** The newest announcements of every project. */
export async function recentAnnouncements(page: number, kind?: AnnouncementKind) {
  await io();
  return announcementPage(page, kind ? { kind } : {});
}

export function announcementsOf(projectId: string, page: number) {
  return announcementPage(page, { projectId });
}

export async function ownAnnouncements(projectId: string, page: number) {
  const table = db().announcement;
  const where = { projectId };
  return paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          kind: true,
          title: true,
          body: true,
          status: true,
          reviewNote: true,
          weekKey: true,
          supportCount: true,
          submittedAt: true,
          publishedAt: true,
        },
      }),
  );
}

export interface SupportContext {
  /** Null when nobody is signed in. */
  viewerId: string | null;
  /** The announcements the viewer supports. */
  supported: Set<string>;
  /** The key of the week in progress: only its announcements can still be supported. */
  weekKey: string;
}

/** Who is looking and which of these announcements they support, in one query. */
export async function supportContext(announcementIds: string[]): Promise<SupportContext> {
  const viewer = await getCurrentUser();
  const weekKey = weekOf(new Date()).key;
  if (!viewer || announcementIds.length === 0) {
    return { viewerId: viewer?.id ?? null, supported: new Set(), weekKey };
  }
  const rows = await db().announcementSupport.findMany({
    where: { userId: viewer.id, announcementId: { in: announcementIds }, valid: true },
    select: { announcementId: true },
  });
  return {
    viewerId: viewer.id,
    supported: new Set(rows.map((row) => row.announcementId)),
    weekKey,
  };
}
