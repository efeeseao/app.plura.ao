import "server-only";

import { db } from "@/lib/db";

export type SaveResult = { ok: true; saved: boolean } | { ok: false; error: string };

/** Saves a published project to someone's list, or takes it off. Doing it twice changes nothing. */
export async function applyFavorite(
  userId: string,
  projectId: string,
  saved: boolean,
): Promise<SaveResult> {
  if (!saved) {
    await db().favorite.deleteMany({ where: { userId, projectId } });
    return { ok: true, saved: false };
  }
  const project = await db().project.findFirst({
    where: { id: projectId, status: "published" },
    select: { ownerId: true },
  });
  if (!project) {
    return { ok: false, error: "Este projecto já não está publicado." };
  }
  if (project.ownerId === userId) {
    return { ok: false, error: "Não precisa de guardar o seu próprio projecto." };
  }
  await db().favorite.createMany({ data: [{ userId, projectId }], skipDuplicates: true });
  return { ok: true, saved: true };
}
