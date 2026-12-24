import { headers } from "next/headers";
import { z } from "zod";

import { clientIp, limitReached } from "@/features/auth/limiter";
import {
  dayKeyOf,
  isBot,
  isInsider,
  linkOfField,
  sourceOf,
  visitCountry,
} from "@/features/metrics/rules";
import {
  recordClick,
  recordPromotionHit,
  recordSiteVisit,
  recordVisit,
  type Visitor,
} from "@/features/metrics/store";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const body = z.object({
  /** The project, for a visit or a link click. */
  projectId: z.string().min(1).max(64).optional(),
  /** The promotion or sponsor, for a view or a click on one. */
  targetId: z.string().min(1).max(64).optional(),
  kind: z.enum(["site-visit", "visit", "click", "promo-view", "promo-click"]),
  link: z.string().max(16).optional(),
  from: z.string().max(2000).optional(),
});

const MAX_BODY_BYTES = 4096;

async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES || !request.body) {
    return null;
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) {
        return text + decoder.decode();
      }
      bytes += chunk.value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

const done = () => new Response(null, { status: 204 });

/**
 * Counts a visit to a project's page or a click on one of its links, and
 * views and clicks of promotions and sponsors. Called by the page itself. It answers the same whatever it decided, so nobody
 * learns from it what counts.
 */
export async function POST(request: Request) {
  const head = await headers();
  const host = head.get("host") ?? "";
  const origin = head.get("origin");
  const site = head.get("sec-fetch-site");
  // Only Plura's own pages may count.
  if (
    (!origin && site !== "same-origin") ||
    (origin && URL.parse(origin)?.host !== host) ||
    (site && site !== "same-origin")
  ) {
    return done();
  }
  const userAgent = head.get("user-agent");
  if (isBot(userAgent)) {
    return done();
  }
  let parsed;
  try {
    const text = await readBody(request);
    if (text === null) {
      return done();
    }
    parsed = body.safeParse(JSON.parse(text));
  } catch {
    return done();
  }
  if (!parsed.success) {
    return done();
  }
  const { projectId, targetId, kind, link, from } = parsed.data;

  try {
    const viewer = await getCurrentUser();
    const ip = await clientIp();
    // Without an account or an address to trust there is nobody to tell apart.
    const visitor: Visitor | null = viewer ? { userId: viewer.id } : ip ? { ip } : null;
    if (!visitor || (await limitReached("metric-record", viewer?.email))) {
      return done();
    }
    const now = new Date();
    if (kind === "site-visit") {
      if (!viewer || viewer.role === "user") {
        await recordSiteVisit({
          day: dayKeyOf(now),
          visitor,
          country:
            process.env.VERCEL === "1" ? visitCountry(head.get("x-vercel-ip-country")) : null,
        });
      }
      return done();
    }
    if (kind === "promo-view" || kind === "promo-click") {
      // The team looking at its own publicity is not an audience.
      if (targetId && viewer?.role !== "admin" && viewer?.role !== "moderator") {
        await recordPromotionHit({
          targetId,
          kind: kind === "promo-view" ? "view" : "click",
          day: dayKeyOf(now),
          visitor,
          now,
          viewerId: viewer?.id,
        });
      }
      return done();
    }
    if (!projectId) {
      return done();
    }
    const project = await db().project.findFirst({
      where: { id: projectId, status: "published" },
      select: {
        ownerId: true,
        mainUrl: true,
        storeUrl: true,
        sourceUrl: true,
        demoUrl: true,
        docsUrl: true,
        otherUrl: true,
        videoUrl: true,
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
    const day = dayKeyOf(now);
    if (kind === "visit") {
      await recordVisit({ projectId, day, visitor, source: sourceOf(from, host) });
    } else {
      const field = (Object.keys(linkOfField) as (keyof typeof linkOfField)[]).find(
        (key) => linkOfField[key] === link,
      );
      if (field && project[field]) {
        await recordClick({ projectId, day, visitor, link: linkOfField[field] });
      }
    }
  } catch (error) {
    console.error("Could not record a metric", error);
  }
  return done();
}
