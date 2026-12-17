import "server-only";

import { isBeforeLaunch, resolveLaunch } from "@/features/launch/rules";
import { db } from "@/lib/db";

export const LAUNCH_KEY = "launch";

/** Whether the team invited this address to come in before the site opens. */
export async function hasEarlyAccess(email: string | null | undefined): Promise<boolean> {
  if (!email) {
    return false;
  }
  const invited = await db().earlyAccess.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true },
  });
  return invited !== null;
}

/**
 * Whether a new account may be created for this address now. Before the
 * site opens, only for the addresses the team invited: the first member
 * numbers are for the people who were asked to come first.
 */
export async function maySignUp(email: string): Promise<boolean> {
  if (!isBeforeLaunch(await launchDate(), new Date())) {
    return true;
  }
  return hasEarlyAccess(email);
}

/** The moment the site opens to everyone, or nothing when it is open already. */
export async function launchDate(): Promise<Date | null> {
  const setting = await db().setting.findUnique({ where: { key: LAUNCH_KEY } });
  return resolveLaunch(setting?.value, process.env.LAUNCH_AT);
}
