import "server-only";

import { io } from "next/cache";

import { compareCandidates } from "@/features/ranking/rules";
import { weekOf } from "@/features/ranking/week";
import { db } from "@/lib/db";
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

export type AnnouncementView = Awaited<ReturnType<typeof recentAnnouncements>>[number];

/** The week in progress: its announcements in today's order. */
export async function weekAnnouncements(take = 50) {
  await io();
  const week = weekOf(new Date());
  const rows = await db().announcement.findMany({
    where: { ...isPublic, weekKey: week.key },
    select: viewSelect,
  });
  const candidate = (row: (typeof rows)[number]) => ({
    id: row.id,
    score: row.supportCount,
    upvotes: row.supportCount,
    publishedAt: row.publishedAt ?? week.start,
  });
  const announcements = rows
    .sort((a, b) => compareCandidates(candidate(a), candidate(b)))
    .slice(0, take);
  return { week, announcements };
}

/** The newest announcements of every project. */
export async function recentAnnouncements(take = 30) {
  await io();
  return db().announcement.findMany({
    where: isPublic,
    select: viewSelect,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

/** A project's public announcements, newest first: its story on Plura. */
export async function announcementsOf(projectId: string, take = 20) {
  return db().announcement.findMany({
    where: { ...isPublic, projectId },
    select: viewSelect,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

/** Every announcement of a project, whatever its state, for its owner. */
export async function ownAnnouncements(projectId: string) {
  return db().announcement.findMany({
    where: { projectId },
    orderBy: { submittedAt: "desc" },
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
  });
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
    where: { userId: viewer.id, announcementId: { in: announcementIds } },
    select: { announcementId: true },
  });
  return {
    viewerId: viewer.id,
    supported: new Set(rows.map((row) => row.announcementId)),
    weekKey,
  };
}
