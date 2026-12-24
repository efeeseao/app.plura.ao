import "server-only";

import { checkedProjectDetails } from "@/features/projects/freshness";
import { lockProject } from "@/features/projects/locking";
import { materialFields } from "@/features/projects/schema";
import { searchTextOf } from "@/features/projects/search";
import { type Changes, type MaterialValues } from "@/features/revisions/rules";
import { type db } from "@/lib/db";

type Tx = Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0];

/** The fields a proposal may touch, out of a whole project. */
export function materialOf(project: MaterialValues): MaterialValues {
  const values: Record<string, unknown> = {};
  for (const field of materialFields) {
    values[field] = project[field];
  }
  return values as MaterialValues;
}

/**
 * Makes a proposal the published page, and removes it. The address stays the
 * same even when the name changes: links to the project never break.
 */
export async function applyRevision(
  tx: Tx,
  project: MaterialValues & { id: string; updatedAt: Date },
  revision: { id: string; status: string; updatedAt: Date },
  changes: Changes,
) {
  await lockProject(tx, project.id);
  const current = await tx.project.findFirst({
    where: { id: project.id, status: "published", updatedAt: project.updatedAt },
    select: { id: true },
  });
  if (!current) {
    return false;
  }
  const { count } = await tx.projectRevision.deleteMany({
    where: {
      id: revision.id,
      status: revision.status,
      updatedAt: revision.updatedAt,
      projectId: project.id,
    },
  });
  if (count === 0) {
    return false;
  }
  const next = { ...materialOf(project), ...changes };
  await tx.project.update({
    where: { id: project.id },
    data: {
      ...changes,
      searchText: searchTextOf(next),
      ...checkedProjectDetails(),
    },
  });
  return true;
}
