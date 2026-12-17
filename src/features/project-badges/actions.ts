"use server";

import { z } from "zod";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/** Records that the owner saw a badge celebrated, so it is not shown again. */
export async function markCelebrated(badgeId: unknown): Promise<void> {
  const user = await getCurrentUser();
  const id = z.string().min(1).max(64).safeParse(badgeId).data;
  if (!user || !id) {
    return;
  }
  try {
    // Only one's own: the owner is part of the condition, not a check made before it.
    await db().projectBadge.updateMany({
      where: { id, celebratedAt: null, project: { ownerId: user.id } },
      data: { celebratedAt: new Date() },
    });
  } catch (error) {
    console.error("Could not record that a badge was celebrated", error);
  }
}
