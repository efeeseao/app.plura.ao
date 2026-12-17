import "server-only";

import { headers } from "next/headers";

import { type LimitedAction, limitKeys, tooManyAttemptsMessage } from "@/features/auth/limits";
import { env } from "@/lib/env";
import { consume, sweepRateLimits } from "@/lib/rate-limit";

/**
 * The visitor's address, from the one header the environment says the proxy
 * sets. Without that setting there is no address to trust: any client can
 * send `x-forwarded-for` itself.
 */
export async function clientIp(): Promise<string | null> {
  const header = env().CLIENT_IP_HEADER;
  if (!header) {
    return null;
  }
  const value = (await headers()).get(header);
  // A proxy that appends keeps the address it saw last.
  return value?.split(",").at(-1)?.trim() ?? null;
}

/**
 * Records one attempt at `action`. Returns nothing when it may go ahead, or
 * the message to show when there were too many.
 */
export async function limitReached(
  action: LimitedAction,
  email?: string,
): Promise<string | undefined> {
  const keys = limitKeys(action, { email, ip: await clientIp() });
  const results = await Promise.all(keys.map(({ key, rule }) => consume(key, rule)));

  // Now and then, clear out counters nobody will look at again.
  if (Math.random() < 0.02) {
    void sweepRateLimits().catch(() => undefined);
  }

  const waits = results.flatMap((result) => (result.allowed ? [] : [result.retryAfter ?? 60]));
  return waits.length > 0 ? tooManyAttemptsMessage(Math.max(...waits)) : undefined;
}
