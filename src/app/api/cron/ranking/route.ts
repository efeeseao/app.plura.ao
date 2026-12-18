import { timingSafeEqual } from "node:crypto";

import { closeEndedFeatures } from "@/features/featured/store";
import { remindProjectOwners } from "@/features/projects/reminders";
import { closeDueWeeks } from "@/features/ranking/store";
import { env } from "@/lib/env";

function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Closes the ranking week on time, for a scheduler to call just after the
 * week turns. Without the secret it does not exist. Calling it twice, or
 * while a visitor triggers the same close, changes nothing.
 */
export async function GET(request: Request): Promise<Response> {
  const secret = env().CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !sameSecret(given, `Bearer ${secret}`)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const closed = await closeDueWeeks();
    const [features, reminders] = await Promise.all([
      closeEndedFeatures().catch((error: unknown) => {
        console.error("Could not close the ended features", error);
        return 0;
      }),
      remindProjectOwners(),
    ]);
    return Response.json({ closed, features, reminders });
  } catch (error) {
    console.error("Could not complete daily project tasks", error);
    return Response.json({ error: "daily tasks failed" }, { status: 500 });
  }
}
