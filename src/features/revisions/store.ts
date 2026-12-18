import "server-only";

import { checkedProjectDetails } from "@/features/projects/freshness";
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
  project: MaterialValues & { id: string },
  changes: Changes,
) {
  const next = { ...materialOf(project), ...changes };
  await tx.project.update({
    where: { id: project.id },
    data: {
      ...changes,
      searchText: searchTextOf(next),
      ...checkedProjectDetails(),
    },
  });
  await tx.projectRevision.deleteMany({ where: { projectId: project.id } });
}
