import "server-only";

import { createUploadthing } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { z } from "zod";

import { limitReached } from "@/features/auth/limiter";
import { MAX_IMAGES } from "@/features/projects/schema";
import { deleteFiles } from "@/features/projects/storage";
import { db, patientTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const f = createUploadthing();

const input = z.object({ projectId: z.string().min(1).max(40) });

/** The signed-in owner of the project, or an error the uploader shows. */
async function ownerOf(projectId: string, files: number) {
  const user = await getCurrentUser();
  if (!user?.onboarded) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing shows only its own error type to the client
    throw new UploadThingError("Entre na sua conta para enviar imagens.");
  }
  const project = await db().project.findFirst({
    where: { id: projectId, ownerId: user.id },
    select: { id: true, logoKey: true, _count: { select: { images: true } } },
  });
  if (!project) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- as above
    throw new UploadThingError("Este projecto não é seu.");
  }
  if (await limitReached("project-upload", user.email)) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- as above
    throw new UploadThingError("Demasiados envios. Tente outra vez mais tarde.");
  }
  return { project, images: project._count.images, files };
}

/** Raster images only. SVG is left out: it can carry scripts. */
const logo = { maxFileSize: "2MB", maxFileCount: 1 } as const;
const picture = { maxFileSize: "4MB", maxFileCount: MAX_IMAGES } as const;

export const projectRoutes = {
  projectLogo: f({ "image/jpeg": logo, "image/png": logo, "image/webp": logo })
    .input(input)
    .middleware(async ({ input: { projectId }, files }) => {
      const { project } = await ownerOf(projectId, files.length);
      return { projectId: project.id, oldKey: project.logoKey };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      await db().project.update({
        where: { id: metadata.projectId },
        data: { logoUrl: file.ufsUrl, logoKey: file.key },
      });
      await deleteFiles([metadata.oldKey]);
      return { url: file.ufsUrl };
    }),

  projectImage: f({ "image/jpeg": picture, "image/png": picture, "image/webp": picture })
    .input(input)
    .middleware(async ({ input: { projectId }, files }) => {
      const { project, images } = await ownerOf(projectId, files.length);
      if (images + files.length > MAX_IMAGES) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- as above
        throw new UploadThingError(`A galeria leva no máximo ${MAX_IMAGES} imagens.`);
      }
      return { projectId: project.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Files of one batch finish at the same time: count and insert in one step.
      const saved = await db().$transaction(async (tx) => {
        const last = await tx.projectImage.aggregate({
          where: { projectId: metadata.projectId },
          _max: { position: true },
          _count: true,
        });
        if (last._count >= MAX_IMAGES) {
          return false;
        }
        await tx.projectImage.create({
          data: {
            projectId: metadata.projectId,
            url: file.ufsUrl,
            key: file.key,
            position: (last._max.position ?? -1) + 1,
          },
        });
        return true;
      }, patientTransaction);
      if (!saved) {
        await deleteFiles([file.key]);
      }
      return { url: file.ufsUrl };
    }),
};
