import "server-only";

import {
  biggestDrop,
  funnelOf,
  median,
  reviewTimes,
  share,
  windowsOf,
} from "@/features/insights/rules";
import { dayKeyOf } from "@/features/metrics/rules";
import { foundUsByOptions } from "@/features/onboarding/questions";
import { db } from "@/lib/db";

const DECISIONS = ["project.approved", "project.changes-requested", "project.rejected"];

/** The published projects that had something happen to them in a span, and what. */
async function liveProjects(from: Date, to: Date) {
  const published = { status: "published" };
  const during = { gte: from, lt: to };
  const [voted, commented, clicked] = await Promise.all([
    db().projectVote.findMany({
      where: { valid: true, value: 1, createdAt: during, project: published },
      distinct: ["projectId"],
      select: { projectId: true },
    }),
    db().projectComment.findMany({
      where: { status: "visible", deletedAt: null, createdAt: during, project: published },
      distinct: ["projectId"],
      select: { projectId: true },
    }),
    db().projectClick.findMany({
      where: { createdAt: during, project: published },
      distinct: ["projectId"],
      select: { projectId: true },
    }),
  ]);
  const ids = (rows: { projectId: string }[]) => rows.map((row) => row.projectId);
  return {
    total: new Set([...ids(voted), ...ids(commented), ...ids(clicked)]).size,
    voted: voted.length,
    commented: commented.length,
    clicked: clicked.length,
  };
}

/**
 * What the team looks at to know whether the directory is alive: projects
 * with real interaction, how far new accounts get, where they came from and
 * how the review is going. Counts only: no name, email or text leaves here.
 */
export async function teamNumbers(days: number) {
  const now = new Date();
  const { from, before } = windowsOf(now, days);
  const during = { gte: from, lt: now };
  // New accounts of the span, the team's own left out.
  const cohort = { createdAt: during, role: "user" };

  const [
    live,
    liveBefore,
    published,
    registered,
    onboarded,
    started,
    sent,
    reached,
    sources,
    decisions,
    queue,
    visits,
    clicks,
    supports,
    comments,
  ] = await Promise.all([
    liveProjects(from, now),
    liveProjects(before, from),
    db().project.count({ where: { status: "published" } }),
    db().user.count({ where: cohort }),
    db().user.count({ where: { ...cohort, onboardedAt: { not: null } } }),
    db().user.count({ where: { ...cohort, projects: { some: {} } } }),
    db().user.count({ where: { ...cohort, projects: { some: { submittedAt: { not: null } } } } }),
    db().user.count({ where: { ...cohort, projects: { some: { publishedAt: { not: null } } } } }),
    db().onboarding.groupBy({
      by: ["foundUsBy"],
      where: { createdAt: during },
      _count: { _all: true },
    }),
    db().auditLog.findMany({
      where: { action: { in: DECISIONS }, targetType: "project", createdAt: during },
      select: { action: true, targetId: true, createdAt: true },
    }),
    db().project.findMany({
      where: { status: "in-review" },
      orderBy: { submittedAt: "asc" },
      select: { submittedAt: true },
    }),
    db().projectVisit.count({ where: { day: { gte: dayKeyOf(from) } } }),
    db().projectClick.count({ where: { day: { gte: dayKeyOf(from) } } }),
    db().projectVote.count({ where: { valid: true, value: 1, createdAt: during } }),
    db().projectComment.count({ where: { status: "visible", deletedAt: null, createdAt: during } }),
  ]);

  const steps = [
    { label: "Criaram conta", count: registered },
    { label: "Concluíram as boas-vindas", count: onboarded },
    { label: "Começaram um projecto", count: started },
    { label: "Enviaram um projecto", count: sent },
    { label: "Têm um projecto publicado", count: reached },
  ];

  const answered = sources.reduce((sum, row) => sum + row._count._all, 0);
  const acquisition = foundUsByOptions
    .map((option) => {
      const count = sources.find((row) => row.foundUsBy === option.value)?._count._all ?? 0;
      return { label: option.label, count, share: share(count, answered) };
    })
    .sort((a, b) => b.count - a.count);

  const sentAt = new Map(
    (
      await db().project.findMany({
        where: { id: { in: [...new Set(decisions.map((decision) => decision.targetId))] } },
        select: { id: true, submittedAt: true },
      })
    ).map((project) => [project.id, project.submittedAt]),
  );
  const times = reviewTimes(
    decisions.map((decision) => ({ projectId: decision.targetId, at: decision.createdAt })),
    sentAt,
  );
  const count = (action: string) => decisions.filter((item) => item.action === action).length;
  const oldest = queue[0]?.submittedAt ?? null;

  return {
    days,
    live: { ...live, before: liveBefore.total, published, share: share(live.total, published) },
    funnel: { steps: funnelOf(steps), drop: biggestDrop(steps) },
    acquisition: { answered, sources: acquisition },
    engagement: {
      visits,
      clicks,
      supports,
      comments,
      clicksPerVisit: share(clicks, visits),
      supportsPerVisit: share(supports, visits),
    },
    review: {
      decided: decisions.length,
      approved: count("project.approved"),
      changes: count("project.changes-requested"),
      rejected: count("project.rejected"),
      rejectedShare: share(count("project.rejected"), decisions.length),
      medianTime: median(times),
      measured: times.length,
      waiting: queue.length,
      oldestWait: oldest ? now.getTime() - oldest.getTime() : null,
    },
  };
}

export type TeamNumbers = Awaited<ReturnType<typeof teamNumbers>>;
