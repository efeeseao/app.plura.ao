import "server-only";

import { createHmac } from "node:crypto";

import { db } from "@/lib/db";
import { env } from "@/lib/env";

export interface RateLimitRule {
  /** The length of the window, in seconds. */
  window: number;
  /** How many attempts fit in one window. */
  max: number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the window frees up, when not allowed. */
  retryAfter: number | null;
}

/** The stored key: a keyed hash, so the table never holds an email or an IP address. */
function hashed(key: string) {
  return createHmac("sha256", env().BETTER_AUTH_SECRET).update(`rate-limit:${key}`).digest("hex");
}

/**
 * Records one attempt against `key` and says whether it fits in the window.
 * The count and the check are one statement, so attempts made at the same
 * instant cannot all slip through, and it holds across server instances
 * because the count lives in the database.
 */
export async function consume(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  const rows = await db().$queryRaw<{ count: number; retry_after: number }[]>`
    INSERT INTO "rate_limit" ("key", "count", "windowStart")
    VALUES (${hashed(key)}, 1, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "rate_limit"."windowStart" <= now() - make_interval(secs => ${rule.window})
        THEN 1 ELSE "rate_limit"."count" + 1 END,
      "windowStart" = CASE
        WHEN "rate_limit"."windowStart" <= now() - make_interval(secs => ${rule.window})
        THEN now() ELSE "rate_limit"."windowStart" END
    RETURNING
      "count",
      ceil(extract(epoch FROM ("windowStart" + make_interval(secs => ${rule.window}) - now())))::int
        AS retry_after
  `;
  const row = rows[0];
  if (!row || row.count <= rule.max) {
    return { allowed: true, retryAfter: null };
  }
  return { allowed: false, retryAfter: Math.max(1, row.retry_after) };
}

/** Removes counters whose window ended more than a day ago. Safe to call at any time. */
export async function sweepRateLimits(): Promise<void> {
  await db().$executeRaw`DELETE FROM "rate_limit" WHERE "windowStart" < now() - interval '1 day'`;
}
