import { db } from "@/lib/db";

const REVIEW = "review";

/** Whether new projects wait for the team before going public. On unless the team turned it off. */
export async function reviewIsOn(): Promise<boolean> {
  const setting = await db().setting.findUnique({ where: { key: REVIEW } });
  return setting?.value !== "off";
}

export const REVIEW_KEY = REVIEW;
