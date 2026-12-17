import "server-only";

import { resolveLaunch } from "@/features/launch/rules";
import { db } from "@/lib/db";

export const LAUNCH_KEY = "launch";

/** The moment the site opens to everyone, or nothing when it is open already. */
export async function launchDate(): Promise<Date | null> {
  const setting = await db().setting.findUnique({ where: { key: LAUNCH_KEY } });
  return resolveLaunch(setting?.value, process.env.LAUNCH_AT);
}
