import "server-only";

import { accountAgeAt, sharedOrigins } from "@/features/admin/rules";
import { linkFields } from "@/features/projects/links";
import { similarProjects } from "@/features/projects/similar";
import { reasonLabel, type ReportTarget } from "@/features/reports/rules";
import { readChanges } from "@/features/revisions/rules";
import { materialOf } from "@/features/revisions/store";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { paginate, slicePage } from "@/lib/pagination";

/** The numbers on the first page of the administration area. */
export async function adminCounts() {
  const [queue, proposals, targets, reports, hiddenProjects, members] = await Promise.all([
    db().project.count({ where: { status: "in-review" } }),
    db().projectRevision.count({ where: { status: "pending", project: { status: "published" } } }),
    db().report.groupBy({ by: ["targetType", "targetId"], where: { resolvedAt: null } }),
    db().commentReport.groupBy({ by: ["commentId"], where: { resolvedAt: null } }),
    db().project.count({ where: { status: "hidden" } }),
    db().user.count(),
  ]);
  const announcements = await db().announcement.count({ where: { status: "in-review" } });
  const features = await db().feature.count({ where: { status: "requested" } });
  return {
    queue: queue + proposals,
    announcements,
    features,
    targetReports: targets.length,
    reports: reports.length,
    hiddenProjects,
    members,
  };
}

/** Projects waiting for the team, oldest first. One that is sent again goes to the end. */
export async function reviewQueue(page: number) {
  const projects = db().project;
  const where = { status: "in-review" };
  const result = await paginate(
    page,
    () => projects.count({ where }),
    (window) =>
      projects.findMany({
        ...window,
        where,
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          tagline: true,
          mainCategory: true,
          submittedAt: true,
          publishedAt: true,
          ownerId: true,
          mainUrl: true,
          storeUrl: true,
          sourceUrl: true,
          demoUrl: true,
          docsUrl: true,
          otherUrl: true,
          owner: {
            select: {
              name: true,
              email: true,
              createdAt: true,
              profile: { select: { username: true } },
            },
          },
        },
      }),
  );
  // Other projects with the same links, so that one sent twice is seen before it is approved.
  const items = await Promise.all(
    result.items.map(async (project) => ({
      ...project,
      similar: await similarProjects(
        project,
        linkFields.map((field) => project[field]),
        "team",
      ),
    })),
  );
  return { ...result, items };
}

const announcementRow = {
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
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      availability: true,
      owner: { select: { name: true } },
    },
  },
} as const;

/** Announcements waiting for the team, oldest first, then the latest public and hidden ones. */
export async function adminAnnouncements(waitingPage: number, decidedPage: number) {
  const announcements = db().announcement;
  const waitingWhere = { status: "in-review" };
  const decidedWhere = { status: { in: ["published", "hidden"] } };
  const [waiting, decided] = await Promise.all([
    paginate(
      waitingPage,
      () => announcements.count({ where: waitingWhere }),
      (window) =>
        announcements.findMany({
          ...window,
          where: waitingWhere,
          orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
          select: announcementRow,
        }),
    ),
    paginate(
      decidedPage,
      () => announcements.count({ where: decidedWhere }),
      (window) =>
        announcements.findMany({
          ...window,
          where: decidedWhere,
          orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
          select: announcementRow,
        }),
    ),
  ]);
  return { waiting, decided };
}

/** Changes proposed to published projects, oldest first, with the page as it is now. */
export async function revisionQueue(page: number) {
  const revisions = db().projectRevision;
  const where = { status: "pending", project: { status: "published" } };
  const result = await paginate(
    page,
    () => revisions.count({ where }),
    (window) =>
      revisions.findMany({
        ...window,
        where,
        orderBy: [{ sentAt: "asc" }, { id: "asc" }],
        include: {
          project: {
            include: {
              owner: { select: { name: true, profile: { select: { username: true } } } },
            },
          },
        },
      }),
  );
  const items = await Promise.all(
    result.items.map(async (revision) => {
      const changes = readChanges(revision.changes);
      return {
        id: revision.id,
        sentAt: revision.sentAt,
        changes,
        current: materialOf(revision.project),
        // Only the links being proposed: the ones already public were looked at before.
        similar: await similarProjects(
          revision.project,
          linkFields.map((field) => changes[field]),
          "team",
        ),
        project: {
          id: revision.project.id,
          name: revision.project.name,
          slug: revision.project.slug,
          owner: revision.project.owner,
        },
      };
    }),
  );
  return { ...result, items };
}

/**
 * Projects and profiles with open reports, the most reported first. Each
 * carries who reported it, why, and what the team can still do about it.
 */
export async function openReports(page: number) {
  const database = db();
  const groupsOnPage = slicePage(
    await database.$queryRaw<{ targetType: string; targetId: string }[]>`
      SELECT r."targetType", r."targetId"
      FROM "report" r
      LEFT JOIN "project" p ON r."targetType" = 'project' AND r."targetId" = p."id"
      LEFT JOIN "user" u ON r."targetType" = 'profile' AND r."targetId" = u."id"
      WHERE r."resolvedAt" IS NULL AND (p."id" IS NOT NULL OR u."id" IS NOT NULL)
      GROUP BY r."targetType", r."targetId"
      ORDER BY COUNT(*) DESC, MIN(r."createdAt") ASC, r."targetType", r."targetId"
    `,
    page,
  );
  if (groupsOnPage.items.length === 0) {
    return { ...groupsOnPage, items: [] };
  }
  const reports = await database.report.findMany({
    where: { resolvedAt: null, OR: groupsOnPage.items },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const idsOf = (type: ReportTarget) => [
    ...new Set(reports.filter((report) => report.targetType === type).map((r) => r.targetId)),
  ];
  const [projects, people] = await Promise.all([
    db().project.findMany({
      where: { id: { in: idsOf("project") } },
      select: { id: true, name: true, slug: true, status: true, tagline: true },
    }),
    db().user.findMany({
      where: { id: { in: [...idsOf("profile"), ...new Set(reports.map((r) => r.reporterId))] } },
      select: {
        id: true,
        name: true,
        hiddenAt: true,
        bannedAt: true,
        profile: { select: { username: true } },
      },
    }),
  ]);
  const projectOf = new Map(projects.map((project) => [project.id, project]));
  const personOf = new Map(people.map((person) => [person.id, person]));

  const groups = new Map<string, typeof reports>();
  for (const report of reports) {
    const key = `${report.targetType}:${report.targetId}`;
    groups.set(key, [...(groups.get(key) ?? []), report]);
  }
  const items = groupsOnPage.items
    .map(({ targetType, targetId }) => {
      const group = groups.get(`${targetType}:${targetId}`) ?? [];
      const first = group[0];
      if (!first) {
        return null;
      }
      const type = first.targetType as ReportTarget;
      const project = type === "project" ? projectOf.get(first.targetId) : undefined;
      const person = type === "profile" ? personOf.get(first.targetId) : undefined;
      if (!project && !person) {
        // The target was deleted: nothing is left to decide.
        return null;
      }
      const reasons = new Map<string, number>();
      for (const report of group) {
        reasons.set(report.reason, (reasons.get(report.reason) ?? 0) + 1);
      }
      return {
        targetType: type,
        targetId: first.targetId,
        label: project?.name ?? person?.name ?? "",
        detail: project?.tagline ?? "",
        href: project
          ? project.slug && `/projectos/${project.slug}`
          : person?.profile && `/@${person.profile.username}`,
        // Whether the public still sees it: what "hide" would change.
        visible: project
          ? project.status === "published"
          : Boolean(person && !person.hiddenAt && !person.bannedAt),
        count: group.length,
        reasons: [...reasons].map(([reason, count]) => ({ label: reasonLabel(reason), count })),
        reports: group.map((report) => ({
          id: report.id,
          reason: reasonLabel(report.reason),
          note: report.note,
          createdAt: report.createdAt,
          reporter: personOf.get(report.reporterId)?.name ?? "Conta apagada",
        })),
      };
    })
    .filter((group) => group !== null);
  return { ...groupsOnPage, items };
}

/** Comments with open reports, the most reported first, then the ones the team has hidden. */
export async function moderationLists(reportedPage: number, hiddenPage: number) {
  const database = db();
  const hiddenWhere = { status: "hidden", deletedAt: null };
  const [groups, hidden] = await Promise.all([
    database.commentReport.groupBy({
      by: ["commentId"],
      where: { resolvedAt: null, comment: { deletedAt: null } },
      orderBy: [{ _count: { commentId: "desc" } }, { commentId: "asc" }],
    }),
    paginate(
      hiddenPage,
      () => database.projectComment.count({ where: hiddenWhere }),
      (window) =>
        database.projectComment.findMany({
          ...window,
          where: hiddenWhere,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: commentSelect,
        }),
    ),
  ]);
  const reported = slicePage(groups, reportedPage);
  const comments = await database.projectComment.findMany({
    where: { id: { in: reported.items.map(({ commentId }) => commentId) }, deletedAt: null },
    select: {
      ...commentSelect,
      reports: {
        where: { resolvedAt: null },
        orderBy: [{ createdAt: "asc" }, { reporterId: "asc" }],
        select: { reason: true, createdAt: true, reporter: { select: { name: true } } },
      },
    },
  });
  const byId = new Map(comments.map((comment) => [comment.id, comment]));
  return {
    hidden,
    reported: {
      ...reported,
      items: reported.items.flatMap(({ commentId }) => byId.get(commentId) ?? []),
    },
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
export async function adminProjects(search: string, page: number) {
  const projects = db().project;
  const where: Prisma.ProjectWhereInput = {
    status: { in: ["published", "hidden"] },
    ...(search && { name: { contains: search, mode: "insensitive" } }),
  };
  return paginate(
    page,
    () => projects.count({ where }),
    (window) =>
      projects.findMany({
        ...window,
        where,
        orderBy: [{ status: "asc" }, { publishedAt: "desc" }, { id: "desc" }],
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
      }),
  );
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
        orderBy: [{ createdAt: "asc" }, { userId: "asc" }],
        select: {
          userId: true,
          value: true,
          valid: true,
          createdAt: true,
          user: {
            select: {
              name: true,
              createdAt: true,
              // Where the person signed in from. Compared, never shown.
              sessions: { select: { ipAddress: true } },
            },
          },
        },
      },
    },
  });
  if (!project) {
    return null;
  }
  const shared = sharedOrigins(
    project.votes.map((vote) => ({
      userId: vote.userId,
      origins: vote.user.sessions.flatMap((session) =>
        session.ipAddress ? [session.ipAddress] : [],
      ),
    })),
  );
  return {
    ...project,
    votes: project.votes.map(({ user, ...vote }) => ({
      ...vote,
      user: { name: user.name },
      age: accountAgeAt(user.createdAt, vote.createdAt),
      origin: shared.get(vote.userId) ?? null,
    })),
  };
}

/** Accounts, found by name or email. Only administrators reach this. */
export async function adminUsers(search: string, page: number) {
  const users = db().user;
  const where: Prisma.UserWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};
  return paginate(
    page,
    () => users.count({ where }),
    (window) =>
      users.findMany({
        ...window,
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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
          badges: { select: { badgeKey: true } },
          profile: { select: { username: true } },
          _count: { select: { projects: true } },
        },
      }),
  );
}

/** The latest things the team did. Read only: nothing here can be changed. */
export async function auditTrail(page: number) {
  const log = db().auditLog;
  return paginate(
    page,
    () => log.count(),
    (window) => log.findMany({ ...window, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
  );
}
