import { headers } from "next/headers";
import { z } from "zod";

import { clientIp, limitReached } from "@/features/auth/limiter";
import { dayKeyOf, isBot, isInsider, isMetricLink, sourceOf } from "@/features/metrics/rules";
import { recordClick, recordVisit, type Visitor } from "@/features/metrics/store";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const body = z.object({
  projectId: z.string().min(1).max(64),
  kind: z.enum(["visit", "click"]),
  link: z.string().max(16).optional(),
  from: z.string().max(2000).optional(),
});

const done = () => new Response(null, { status: 204 });

/**
 * Counts a visit to a project's page or a click on one of its links. Called
 * by the page itself. It answers the same whatever it decided, so nobody
 * learns from it what counts.
 */
export async function POST(request: Request) {
  const head = await headers();
  const host = head.get("host") ?? "";
  const origin = head.get("origin");
  const site = head.get("sec-fetch-site");
  // Only Plura's own pages may count.
  if ((origin && URL.parse(origin)?.host !== host) || (site && site !== "same-origin")) {
    return done();
  }
  const userAgent = head.get("user-agent");
  if (isBot(userAgent)) {
    return done();
  }
  let parsed;
  try {
    parsed = body.safeParse(JSON.parse(await request.text()));
  } catch {
    return done();
  }
  if (!parsed.success) {
    return done();
  }
  const { projectId, kind, link, from } = parsed.data;

  try {
    const viewer = await getCurrentUser();
    const ip = await clientIp();
    // Without an account or an address to trust there is nobody to tell apart.
    const visitor: Visitor | null = viewer
      ? { userId: viewer.id }
      : ip && userAgent
        ? { ip, userAgent }
        : null;
    if (!visitor || (await limitReached("metric-record"))) {
      return done();
    }
    const project = await db().project.findFirst({
      where: { id: projectId, status: "published" },
      select: {
        ownerId: true,
        credits: { where: { status: "accepted" }, select: { userId: true } },
      },
    });
    if (!project) {
      return done();
    }
    const creatorIds = project.credits.map((credit) => credit.userId);
    if (isInsider(viewer, { ownerId: project.ownerId, creatorIds })) {
      return done();
    }
    const day = dayKeyOf(new Date());
    if (kind === "visit") {
      await recordVisit({ projectId, day, visitor, source: sourceOf(from, host) });
    } else if (isMetricLink(link)) {
      await recordClick({ projectId, day, visitor, link });
    }
  } catch (error) {
    console.error("Could not record a metric", error);
  }
  return done();
}
