import "server-only";

import { projectInterests } from "@/features/projects/recommendations/rules";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const historySize = 20;
const projectCategories = { id: true, mainCategory: true, secondaryCategories: true } as const;

export async function viewerInterests() {
  const viewer = await getCurrentUser();
  if (!viewer) {
    return null;
  }

  const [favorites, supports] = await Promise.all([
    db().favorite.findMany({
      where: { userId: viewer.id, project: { status: "published" } },
      select: { project: { select: projectCategories } },
      orderBy: [{ createdAt: "desc" }, { projectId: "asc" }],
      take: historySize,
    }),
    db().projectVote.findMany({
      where: { userId: viewer.id, value: 1, valid: true, project: { status: "published" } },
      select: { project: { select: projectCategories } },
      orderBy: [{ updatedAt: "desc" }, { projectId: "asc" }],
      take: historySize,
    }),
  ]);

  return projectInterests(
    favorites.map(({ project }) => project),
    supports.map(({ project }) => project),
  );
}
