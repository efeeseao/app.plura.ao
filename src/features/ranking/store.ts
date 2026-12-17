import "server-only";

import { projectBadgeEarned } from "@/features/notifications/events";
import { milestonesReached, rank, RANKING_SIZE, weeklyBadgeAt } from "@/features/ranking/rules";
import { nextWeek, type Week, weekFromKey, weekOf, weekTitle } from "@/features/ranking/week";
import { db, patientTransaction } from "@/lib/db";
import { PIONEER_PROJECT_LIMIT, type ProjectBadgeKey } from "@/lib/project-badges";

type Tx = Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0];

/** How far back a first close will go looking for weeks nobody closed. */
const MAX_CATCH_UP = 12;

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

/**
 * Closes every week that has ended and is not closed yet. Safe to call on
 * any request and from a scheduler at once: a week is closed exactly one
 * time, by whoever gets there first. Returns the keys it closed.
 */
export async function closeDueWeeks(now = new Date()): Promise<string[]> {
  const current = weekOf(now);
  const latest = await db().rankingWeek.findFirst({
    orderBy: { endsAt: "desc" },
    select: { key: true },
  });
  let week: Week | null = null;
  if (latest) {
    const closed = weekFromKey(latest.key);
    week = closed ? nextWeek(closed) : null;
  } else {
    // Nothing closed yet: the ranking starts with the first announcement ever published.
    const first = await db().announcement.findFirst({
      where: { publishedAt: { not: null } },
      orderBy: { publishedAt: "asc" },
      select: { publishedAt: true },
    });
    week = first?.publishedAt ? weekOf(first.publishedAt) : null;
  }
  if (!week || week.end.getTime() > now.getTime()) {
    return [];
  }
  // After a long silence, only the last weeks are worth going back for.
  const oldest = current.start.getTime() - MAX_CATCH_UP * 7 * 86_400_000;
  while (week.start.getTime() < oldest) {
    week = nextWeek(week);
  }

  const closed: string[] = [];
  while (week.end.getTime() <= now.getTime()) {
    if (await closeWeek(week)) {
      closed.push(week.key);
    }
    week = nextWeek(week);
  }
  return closed;
}

/**
 * Freezes one week: the projects that announced in it, in order of the
 * supports their announcement had when it ended, and the badges of the first
 * places. False when the week was already closed.
 */
async function closeWeek(week: Week): Promise<boolean> {
  try {
    const awards = await db().$transaction(async (tx) => {
      // The key is unique: a second close of the same week stops here.
      await tx.rankingWeek.create({
        data: { key: week.key, startsAt: week.start, endsAt: week.end },
      });
      // One public announcement per project per week, so one candidate each.
      const announcements = await tx.announcement.findMany({
        where: { weekKey: week.key, status: "published", project: { status: "published" } },
        select: {
          id: true,
          title: true,
          kind: true,
          publishedAt: true,
          project: { select: { id: true, name: true, slug: true, tagline: true, ownerId: true } },
        },
      });
      // Counted from the supports themselves, and only those given before the week ended.
      const supports = await tx.announcementSupport.groupBy({
        by: ["announcementId"],
        where: {
          announcementId: { in: announcements.map((announcement) => announcement.id) },
          valid: true,
          createdAt: { lt: week.end },
        },
        _count: true,
      });
      const count = (announcementId: string) =>
        supports.find((row) => row.announcementId === announcementId)?._count ?? 0;

      const order = rank(
        announcements.map((announcement) => {
          const upvotes = count(announcement.id);
          return {
            ...announcement.project,
            title: announcement.title,
            kind: announcement.kind,
            upvotes,
            downvotes: 0,
            score: upvotes,
            publishedAt: announcement.publishedAt ?? week.start,
          };
        }),
      ).slice(0, RANKING_SIZE);

      if (order.length > 0) {
        await tx.rankingEntry.createMany({
          data: order.map((entry) => ({
            weekKey: week.key,
            rank: entry.rank,
            projectId: entry.id,
            projectName: entry.name,
            projectSlug: entry.slug,
            tagline: entry.tagline,
            announcementTitle: entry.title,
            announcementKind: entry.kind,
            score: entry.score,
            upvotes: entry.upvotes,
            downvotes: entry.downvotes,
          })),
        });
      }
      const earned = order.flatMap((entry) => {
        const badgeKey = weeklyBadgeAt(entry.rank, entry.upvotes);
        return badgeKey ? [{ entry, badgeKey }] : [];
      });
      if (earned.length > 0) {
        await tx.projectBadge.createMany({
          data: earned.map(({ entry, badgeKey }) => ({
            projectId: entry.id,
            badgeKey,
            period: week.key,
            rank: entry.rank,
          })),
        });
      }
      // The close is the team's record too, though no person made it.
      await tx.auditLog.create({
        data: {
          actorId: null,
          actorName: "Sistema",
          action: "ranking.closed",
          targetType: "ranking",
          targetId: week.key,
          targetLabel: weekTitle(week),
          reason:
            order.length === 1
              ? "1 projecto classificado"
              : `${order.length} projectos classificados`,
        },
      });
      return earned;
    }, patientTransaction);

    for (const { entry, badgeKey } of awards) {
      await projectBadgeEarned(entry.ownerId, {
        badgeKey,
        project: entry.name,
        slug: entry.slug,
        period: week.key,
      });
    }
    return true;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return false;
    }
    throw error;
  }
}

/**
 * Gives a project the support badges it has just reached. Called with the
 * vote, inside its transaction. A badge once earned stays, even if votes are
 * taken back later.
 */
export async function awardMilestones(
  tx: Tx,
  projectId: string,
  upvotes: number,
): Promise<ProjectBadgeKey[]> {
  // The smallest mark is ten: most votes need no query at all.
  if (upvotes < 10) {
    return [];
  }
  const held = await tx.projectBadge.findMany({
    where: { projectId, badgeKey: { startsWith: "upvotes-" } },
    select: { badgeKey: true },
  });
  const reached = milestonesReached(
    upvotes,
    held.map((badge) => badge.badgeKey),
  );
  if (reached.length > 0) {
    await tx.projectBadge.createMany({
      data: reached.map((badgeKey) => ({ projectId, badgeKey })),
      skipDuplicates: true,
    });
  }
  return reached;
}

/**
 * Numbers the first projects published as pioneers, in the order they went
 * public. Run after every publication; it also catches up on any project
 * that was published before the badge existed.
 */
export async function awardPioneers(): Promise<void> {
  try {
    // The highest number given so far, not how many badges exist: a pioneer
    // that was later deleted keeps its number out of circulation.
    const last = await db().projectBadge.aggregate({
      where: { badgeKey: "pioneer" },
      _max: { rank: true },
    });
    let given = last._max.rank ?? 0;
    if (given >= PIONEER_PROJECT_LIMIT) {
      return;
    }
    const waiting = await db().project.findMany({
      where: { publishedAt: { not: null }, badges: { none: { badgeKey: "pioneer" } } },
      orderBy: { publishedAt: "asc" },
      take: PIONEER_PROJECT_LIMIT - given,
      select: { id: true, name: true, slug: true, ownerId: true },
    });
    for (const project of waiting) {
      given += 1;
      try {
        await db().projectBadge.create({
          data: { projectId: project.id, badgeKey: "pioneer", rank: given },
        });
      } catch (error) {
        if (isUniqueViolation(error)) {
          // Another request took this number a moment ago: the next run settles it.
          return;
        }
        throw error;
      }
      await projectBadgeEarned(project.ownerId, {
        badgeKey: "pioneer",
        project: project.name,
        slug: project.slug,
        period: null,
      });
    }
  } catch (error) {
    console.error("Could not award the pioneer badge", error);
  }
}
