import "server-only";

import { accountAgeAt } from "@/features/admin/rules";
import { db } from "@/lib/db";

/** The numbers on the first page of the administration area. */
export async function adminCounts() {
  const [queue, reports, hiddenProjects, members] = await Promise.all([
    db().project.count({ where: { status: "in-review" } }),
    db().commentReport.groupBy({ by: ["commentId"], where: { resolvedAt: null } }),
    db().project.count({ where: { status: "hidden" } }),
    db().user.count(),
  ]);
  return { queue, reports: reports.length, hiddenProjects, members };
}

/** Projects waiting for the team, oldest first. One that is sent again goes to the end. */
export async function reviewQueue() {
  return db().project.findMany({
    where: { status: "in-review" },
    orderBy: { submittedAt: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      tagline: true,
      mainCategory: true,
      submittedAt: true,
      publishedAt: true,
      owner: {
        select: {
          name: true,
          email: true,
          createdAt: true,
          profile: { select: { username: true } },
        },
      },
    },
  });
}

/** Comments with open reports, the most reported first, then the ones the team has hidden. */
export async function moderationLists() {
  const [reported, hidden] = await Promise.all([
    db().projectComment.findMany({
      where: { deletedAt: null, reports: { some: { resolvedAt: null } } },
      select: {
        ...commentSelect,
        reports: {
          where: { resolvedAt: null },
          orderBy: { createdAt: "asc" },
          select: { reason: true, createdAt: true, reporter: { select: { name: true } } },
        },
      },
    }),
    db().projectComment.findMany({
      where: { status: "hidden", deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: commentSelect,
    }),
  ]);
  return {
    reported: reported.sort((a, b) => b.reports.length - a.reports.length),
    hidden,
  };
}

const commentSelect = {
  id: true,
  body: true,
  status: true,
  createdAt: true,
  author: { select: { name: true } },
  project: { select: { name: true, slug: true } },
} as const;

/** Published and hidden projects, for the team to find one by name. */
export async function adminProjects(search: string) {
  return db().project.findMany({
    where: {
      status: { in: ["published", "hidden"] },
      ...(search && { name: { contains: search, mode: "insensitive" } }),
    },
    orderBy: [{ status: "asc" }, { publishedAt: "desc" }],
    take: 50,
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      reviewNote: true,
      score: true,
      upvotes: true,
      downvotes: true,
      publishedAt: true,
      owner: { select: { name: true } },
      badges: {
        where: { badgeKey: { in: ["staff-pick", "project-of-month"] } },
        select: { badgeKey: true, period: true },
      },
    },
  });
}

/** Every vote on a project, with how old each account was when it voted. */
export async function projectVotes(projectId: string) {
  const project = await db().project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      slug: true,
      score: true,
      upvotes: true,
      downvotes: true,
      votes: {
        orderBy: { createdAt: "asc" },
        select: {
          userId: true,
          value: true,
          valid: true,
          createdAt: true,
          user: { select: { name: true, createdAt: true } },
        },
      },
    },
  });
  if (!project) {
    return null;
  }
  return {
    ...project,
    votes: project.votes.map((vote) => ({
      ...vote,
      age: accountAgeAt(vote.user.createdAt, vote.createdAt),
    })),
  };
}

/** Accounts, found by name or email. Only administrators reach this. */
export async function adminUsers(search: string) {
  return db().user.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      trusted: true,
      hiddenAt: true,
      hiddenReason: true,
      bannedAt: true,
      banReason: true,
      createdAt: true,
      profile: { select: { username: true } },
      _count: { select: { projects: true } },
    },
  });
}

/** The latest things the team did. Read only: nothing here can be changed. */
export async function auditTrail(take = 100) {
  return db().auditLog.findMany({ orderBy: { createdAt: "desc" }, take });
}
