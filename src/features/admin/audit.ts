import type { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/session";

type Client = Pick<ReturnType<typeof db>, "auditLog">;

export interface AuditEntry {
  action: string;
  targetType: "project" | "comment" | "vote" | "user" | "setting" | "promotion" | "sponsor";
  targetId: string;
  /** What the target was called when this happened. */
  targetLabel: string;
  reason?: string;
}

/**
 * Writes down what a member of the team did. Called inside the same
 * transaction as the action itself: one never happens without the other.
 * There is no function to change or remove an entry, by design.
 */
export async function record(client: Client, actor: CurrentUser, entry: AuditEntry) {
  await client.auditLog.create({
    data: {
      actorId: actor.id,
      actorName: actor.name,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      targetLabel: entry.targetLabel.slice(0, 200),
      reason: entry.reason ?? null,
    },
  });
}
