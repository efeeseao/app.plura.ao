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
