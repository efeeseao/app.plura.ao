import "server-only";

import { createHmac, randomBytes } from "node:crypto";

import { type MetricLink } from "@/features/metrics/rules";
import { db } from "@/lib/db";

let cached: { day: string; salt: string } | undefined;

/**
 * The day's secret. The first record of a day creates it and deletes the
 * earlier ones: from then on yesterday's hashes cannot be tied to anyone.
 */
async function saltOf(day: string): Promise<string> {
  if (cached?.day === day) {
    return cached.salt;
  }
  await db().metricSalt.createMany({
    data: [{ day, salt: randomBytes(32).toString("hex") }],
    skipDuplicates: true,
  });
  const row = await db().metricSalt.findUniqueOrThrow({ where: { day } });
  await db().metricSalt.deleteMany({ where: { day: { lt: day } } });
  cached = row;
  return row.salt;
}

/** Who a visitor is, to tell them apart from the others. */
export type Visitor = { userId: string } | { ip: string; userAgent: string };

async function visitorKey(day: string, visitor: Visitor): Promise<string> {
  const who = "userId" in visitor ? `u:${visitor.userId}` : `a:${visitor.ip}|${visitor.userAgent}`;
  return createHmac("sha256", await saltOf(day))
    .update(who)
    .digest("hex")
    .slice(0, 32);
}

/** Counts each visitor once across Plura for the current day. */
export async function recordSiteVisit(input: {
  day: string;
  visitor: Visitor;
  country: string | null;
}): Promise<void> {
  const visitor = await visitorKey(input.day, input.visitor);
  const { day, country } = input;
  const created = await db().siteVisit.createMany({
    data: [{ day, visitor, country }],
    skipDuplicates: true,
  });
  if (country && created.count === 0) {
    await db().siteVisit.updateMany({ where: { day, visitor, country: null }, data: { country } });
  }
}

/** Records a visit, unless this visitor already has one for this project today. */
export async function recordVisit(input: {
  projectId: string;
  day: string;
  visitor: Visitor;
  source: string;
}): Promise<void> {
  const visitor = await visitorKey(input.day, input.visitor);
  await db().projectVisit.createMany({
    data: [{ projectId: input.projectId, day: input.day, visitor, source: input.source }],
    skipDuplicates: true,
  });
}

/** Records a click on a link, once per visitor per link per day. */
export async function recordClick(input: {
  projectId: string;
  day: string;
  visitor: Visitor;
  link: MetricLink;
}): Promise<void> {
  const visitor = await visitorKey(input.day, input.visitor);
  await db().projectClick.createMany({
    data: [{ projectId: input.projectId, day: input.day, visitor, link: input.link }],
    skipDuplicates: true,
  });
}

/**
 * Records that someone saw or clicked a promotion, a sponsor or a featured
 * project that is on air, once per visitor per day for each. An id that is neither is ignored.
 */
export async function recordPromotionHit(input: {
  targetId: string;
  kind: "view" | "click";
  day: string;
  visitor: Visitor;
  now: Date;
  /** The account looking, when there is one. */
  viewerId?: string;
}): Promise<void> {
  const [promotion, sponsor] = await Promise.all([
    db().promotion.findFirst({
      where: {
        id: input.targetId,
        active: true,
        startsAt: { lte: input.now },
        OR: [{ endsAt: null }, { endsAt: { gt: input.now } }],
      },
      select: { id: true },
    }),
    db().sponsor.findFirst({ where: { id: input.targetId, active: true }, select: { id: true } }),
  ]);
  let known = Boolean(promotion ?? sponsor);
  if (!known) {
    const feature = await db().feature.findFirst({
      where: {
        id: input.targetId,
        status: "approved",
        startsAt: { lte: input.now },
        endsAt: { gt: input.now },
        project: { status: "published" },
      },
      select: { project: { select: { ownerId: true } } },
    });
    // The owner looking at their own featured project is not an audience.
    known = feature !== null && feature.project.ownerId !== input.viewerId;
  }
  if (!known) {
    return;
  }
  const visitor = await visitorKey(input.day, input.visitor);
  await db().promotionHit.createMany({
    data: [{ targetId: input.targetId, kind: input.kind, day: input.day, visitor }],
    skipDuplicates: true,
  });
}
