import "server-only";

import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { limitReached } from "@/features/auth/limiter";
import { deleteAvatarFile } from "@/features/profile/avatar-storage";
import { ensureProfile } from "@/features/profile/queries";
import { projectRoutes } from "@/features/projects/uploads";
import { promotionRoutes } from "@/features/promotions/uploads";
import { db } from "@/lib/db";
import { projectUploadsEnabled } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";

const f = createUploadthing();

/** One photo, a real raster image, small. SVG is left out: it can carry scripts. */
const photo = { maxFileSize: "2MB", maxFileCount: 1 } as const;

const sharedRoutes = {
  avatar: f({ "image/jpeg": photo, "image/png": photo, "image/webp": photo })
    .middleware(async () => {
      const user = await getCurrentUser();
      if (!user?.onboarded) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing shows only its own error type to the client
        throw new UploadThingError("Entre na sua conta para enviar uma fotografia.");
      }
      if (await limitReached("avatar-upload", user.email)) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- as above
        throw new UploadThingError("Demasiados envios. Tente outra vez mais tarde.");
      }
      return { userId: user.id, name: user.name };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const profile = await ensureProfile({ id: metadata.userId, name: metadata.name });
      await db().$transaction([
        db().user.update({ where: { id: metadata.userId }, data: { image: file.ufsUrl } }),
        db().profile.update({ where: { userId: metadata.userId }, data: { avatarKey: file.key } }),
      ]);
      if (profile.avatarKey && profile.avatarKey !== file.key) {
        await deleteAvatarFile(profile.avatarKey);
      }
      return { url: file.ufsUrl };
    }),
  ...promotionRoutes,
} satisfies FileRouter;

export type UploadRouter = typeof sharedRoutes & typeof projectRoutes;

export function getUploadRouter(): FileRouter {
  return projectUploadsEnabled() ? { ...sharedRoutes, ...projectRoutes } : sharedRoutes;
}
