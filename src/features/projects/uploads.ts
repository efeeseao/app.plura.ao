import "server-only";

import { createUploadthing } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { z } from "zod";

import { limitReached } from "@/features/auth/limiter";
import { lockProject } from "@/features/projects/locking";
import { MAX_IMAGES } from "@/features/projects/schema";
import { deleteFiles } from "@/features/projects/storage";
import { db, patientTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const f = createUploadthing();

const input = z.object({ projectId: z.string().min(1).max(40) });
const editableStatuses = ["draft", "changes-requested", "rejected", "withdrawn", "published"];

function editableProject(id: string, ownerId: string) {
  return {
    id,
    ownerId,
    status: { in: editableStatuses },
    owner: { bannedAt: null, hiddenAt: null },
  };
}

async function ownerOf(projectId: string) {
  const user = await getCurrentUser();
  if (!user?.onboarded) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
    throw new UploadThingError("Entre na sua conta para enviar imagens.");
  }
  if (await limitReached("project-upload", user.email)) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
    throw new UploadThingError("Demasiados envios. Tente outra vez mais tarde.");
  }
  const project = await db().project.findFirst({
    where: editableProject(projectId, user.id),
    select: { _count: { select: { images: true } } },
  });
  if (!project) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
    throw new UploadThingError("Não pode alterar as imagens deste projecto.");
  }
  return { metadata: { projectId, ownerId: user.id }, images: project._count.images };
}

const mediaUrl = (key: string) => `/api/project-media/${encodeURIComponent(key)}`;

const logo = { maxFileSize: "2MB", maxFileCount: 1, acl: "private" } as const;
const picture = { maxFileSize: "4MB", maxFileCount: MAX_IMAGES, acl: "private" } as const;

export const projectRoutes = {
  projectLogo: f({ "image/jpeg": logo, "image/png": logo, "image/webp": logo })
    .input(input)
    .middleware(async ({ input: { projectId }, files }) => {
      if (files.length !== 1) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
        throw new UploadThingError("Envie um logótipo de cada vez.");
      }
      const { metadata } = await ownerOf(projectId);
      return metadata;
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const url = mediaUrl(file.key);
      const saved = await db().$transaction(async (tx) => {
        await lockProject(tx, metadata.projectId);
        const stored = await tx.project.findFirst({
          where: { id: metadata.projectId, logoKey: file.key },
          select: { id: true, logoKey: true },
        });
        if (stored) {
          return stored;
        }
        const project = await tx.project.findFirst({
          where: editableProject(metadata.projectId, metadata.ownerId),
          select: { id: true, logoKey: true },
        });
        if (!project) {
          return null;
        }
        await tx.project.update({
          where: { id: project.id },
          data: { logoKey: file.key, logoUrl: url },
        });
        return project;
      }, patientTransaction);
      if (!saved) {
        await deleteFiles([file.key]);
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
        throw new UploadThingError("Já não pode alterar o logótipo deste projecto.");
      }
      if (saved.logoKey !== file.key) {
        await deleteFiles([saved.logoKey]);
      }
      return { url };
    }),

  projectImage: f({ "image/jpeg": picture, "image/png": picture, "image/webp": picture })
    .input(input)
    .middleware(async ({ input: { projectId }, files }) => {
      const { metadata, images } = await ownerOf(projectId);
      if (images + files.length > MAX_IMAGES) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
        throw new UploadThingError(`A galeria leva no máximo ${MAX_IMAGES} imagens.`);
      }
      return metadata;
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const url = mediaUrl(file.key);
      const saved = await db().$transaction(async (tx) => {
        await lockProject(tx, metadata.projectId);
        const stored = await tx.projectImage.findFirst({
          where: { projectId: metadata.projectId, key: file.key },
          select: { id: true },
        });
        if (stored) {
          return true;
        }
        const project = await tx.project.findFirst({
          where: editableProject(metadata.projectId, metadata.ownerId),
          select: { images: { select: { position: true }, orderBy: { position: "desc" } } },
        });
        if (!project || project.images.length >= MAX_IMAGES) {
          return false;
        }
        await tx.projectImage.create({
          data: {
            projectId: metadata.projectId,
            url,
            key: file.key,
            position: (project.images[0]?.position ?? -1) + 1,
          },
        });
        await tx.project.update({
          where: { id: metadata.projectId },
          data: { updatedAt: new Date() },
        });
        return true;
      }, patientTransaction);
      if (!saved) {
        await deleteFiles([file.key]);
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing serializes its own error type
        throw new UploadThingError("A galeria está cheia ou já não pode ser alterada.");
      }
      return { url };
    }),
};
