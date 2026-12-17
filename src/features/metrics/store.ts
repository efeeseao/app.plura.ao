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
