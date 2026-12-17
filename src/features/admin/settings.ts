import { db } from "@/lib/db";

const REVIEW = "review";

/** Whether new projects wait for the team before going public. On unless the team turned it off. */
export async function reviewIsOn(): Promise<boolean> {
  const setting = await db().setting.findUnique({ where: { key: REVIEW } });
  return setting?.value !== "off";
}

export const REVIEW_KEY = REVIEW;

/** Announcements have a switch of their own: the two queues are run apart. */
export const ANNOUNCEMENT_REVIEW_KEY = "announcement-review";

/** Whether announcements wait for the team before going public. On unless the team turned it off. */
export async function announcementReviewIsOn(): Promise<boolean> {
  const setting = await db().setting.findUnique({ where: { key: ANNOUNCEMENT_REVIEW_KEY } });
  return setting?.value !== "off";
}

export const MAINTENANCE_KEY = "maintenance";

/** Whether the environment itself closes the site, for when the database is what is being worked on. */
export function maintenanceForced(): boolean {
  return process.env.MAINTENANCE_MODE === "on";
}

/** Whether the site is closed for maintenance: only the team gets in. Off unless someone turned it on. */
export async function maintenanceIsOn(): Promise<boolean> {
  if (maintenanceForced()) {
    return true;
  }
  const setting = await db().setting.findUnique({ where: { key: MAINTENANCE_KEY } });
  return setting?.value === "on";
}
