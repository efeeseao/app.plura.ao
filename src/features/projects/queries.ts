import "server-only";

import { io } from "next/cache";

import { emptyProject, type ProjectValues } from "@/features/projects/schema";
import { db } from "@/lib/db";

/** Everything a project page shows, whoever looks at it. */
const pageInclude = {
  images: { orderBy: { position: "asc" } },
  owner: { select: { name: true, image: true, profile: { select: { username: true } } } },
  credits: {
    orderBy: { invitedAt: "asc" },
    include: {
      user: { select: { name: true, image: true, profile: { select: { username: true } } } },
    },
  },
} as const;

/** A project as its owner sees it, or null when it is not theirs. */
export async function getOwnProject(id: string, ownerId: string) {
  return db().project.findFirst({ where: { id, ownerId }, include: pageInclude });
}

export type OwnProject = NonNullable<Awaited<ReturnType<typeof getOwnProject>>>;

/**
 * The project behind a public address. Published projects are for everyone;
 * anything else only for its owner, who is told so on the page.
 */
export async function getProjectBySlug(slug: string, viewerId: string | null) {
  // The database client draws random values when it is first built: per request, never in the static shell.
  await io();
  const project = await db().project.findUnique({ where: { slug }, include: pageInclude });
  if (!project) {
    return null;
  }
  return project.status === "published" || project.ownerId === viewerId ? project : null;
}

/** Only what a search engine or a link preview may read: published projects. */
export async function getPublishedSummary(slug: string) {
  await io();
  return db().project.findFirst({
    where: { slug, status: "published" },
    select: {
      name: true,
      tagline: true,
      slug: true,
      images: { orderBy: { position: "asc" }, take: 1 },
    },
  });
}

const cardSelect = {
  id: true,
  slug: true,
  status: true,
  name: true,
  tagline: true,
  logoUrl: true,
  mainCategory: true,
  stage: true,
  reviewNote: true,
  updatedAt: true,
} as const;

export type ProjectCardData = Awaited<ReturnType<typeof listOwnProjects>>[number];

/** Every project a person is responsible for, most recently touched first. */
export async function listOwnProjects(ownerId: string) {
  return db().project.findMany({
    where: { ownerId },
    select: cardSelect,
    orderBy: { updatedAt: "desc" },
  });
}

/**
 * The published projects on someone's profile: the ones they are responsible
 * for and the ones where they accepted a creator credit.
 */
export async function listPublishedProjectsOf(userId: string) {
  return db().project.findMany({
    where: {
      status: "published",
      OR: [{ ownerId: userId }, { credits: { some: { userId, status: "accepted" } } }],
    },
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
  });
}

/** The creator credits waiting for this person's answer. */
export async function listPendingCredits(userId: string) {
  return db().projectCredit.findMany({
    where: { userId, status: "pending" },
    orderBy: { invitedAt: "desc" },
    select: {
      id: true,
      role: true,
      project: {
        select: {
          name: true,
          owner: { select: { name: true, profile: { select: { username: true } } } },
        },
      },
    },
  });
}

/** A stored project as the form holds it: "" where nothing was answered. */
export function toValues(project: {
  [Key in keyof ProjectValues]: ProjectValues[Key] extends string[] ? string[] : string | null;
}): ProjectValues {
  const values: Record<string, string | string[]> = {};
  for (const key of Object.keys(emptyProject)) {
    const stored = project[key as keyof ProjectValues];
    values[key] = stored ?? "";
  }
  return values as ProjectValues;
}
