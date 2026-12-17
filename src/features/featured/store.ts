import "server-only";

import { io } from "next/cache";

import { featureEndedEmail, featureReach } from "@/features/auth/emails";
import { reachOfTargets } from "@/features/featured/queries";
import { teamDecided } from "@/features/notifications/events";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";

/**
 * Tells the owners of the features whose period has ended, once each, with
 * what the feature reached. Safe to call at any time and from several places
 * at once: a feature is claimed before anyone is told. Returns how many.
 */
export async function closeEndedFeatures(now = new Date()): Promise<number> {
  const due = await db().feature.findMany({
    where: { status: "approved", endsAt: { lte: now }, endNoticeAt: null },
    take: 50,
    select: {
      id: true,
      project: {
        select: { id: true, name: true, owner: { select: { id: true, email: true, name: true } } },
      },
    },
  });
  if (due.length === 0) {
    return 0;
  }
  const reach = await reachOfTargets(due.map((feature) => feature.id));
  let told = 0;
  for (const feature of due) {
    const claimed = await db().feature.updateMany({
      where: { id: feature.id, endNoticeAt: null },
      data: { endNoticeAt: now },
    });
    if (claimed.count === 0) {
      continue;
    }
    told += 1;
    const { project } = feature;
    const numbers = reach.get(feature.id) ?? { views: 0, clicks: 0 };
    const path = `/publicar/${project.id}/destacar`;
    // A notice that fails is not tried again: better one missing than the same one twice.
    try {
      await teamDecided(
        project.owner.id,
        `O destaque do projecto ${project.name} terminou: ${featureReach(numbers)}.`,
        path,
      );
      await sendEmail(
        featureEndedEmail(project.owner, {
          project: project.name,
          ...numbers,
          url: `${env().BETTER_AUTH_URL}${path}`,
        }),
      );
    } catch (error) {
      console.error("Could not tell an owner that a feature ended", error);
    }
  }
  return told;
}

/** The same, for a page to call: it never fails the page that asked. */
export async function ensureFeaturesClosed(): Promise<void> {
  await io();
  try {
    await closeEndedFeatures();
  } catch (error) {
    console.error("Could not close the ended features", error);
  }
}
