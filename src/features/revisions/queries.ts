import "server-only";

import { readChanges } from "@/features/revisions/rules";
import { db } from "@/lib/db";

/** The changes an owner has proposed to their published project, if any. */
export async function getRevision(projectId: string) {
  const revision = await db().projectRevision.findUnique({
    where: { projectId },
    select: { status: true, note: true, changes: true },
  });
  return revision && { ...revision, changes: readChanges(revision.changes) };
}
