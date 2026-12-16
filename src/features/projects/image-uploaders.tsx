"use client";

import {
  Cancel01Icon,
  Delete02Icon,
  Image01Icon,
  Loading03Icon,
  StarIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { ProjectLogo } from "@/components/project-logo";
import { Button } from "@/components/ui/button";
import { IMAGE_TYPES, useUploadThing } from "@/features/profile/uploadthing";
import { makeCover, removeImage, removeLogo } from "@/features/projects/actions";
import { MAX_IMAGES } from "@/features/projects/schema";

const MB = 1024 * 1024;

/** Why these files cannot be uploaded, or nothing when they can. Checked again on the server. */
export function imagesProblem(
  files: { type: string; size: number }[],
  limits: { maxBytes: number; room: number },
): string | undefined {
  if (files.length > limits.room) {
    return limits.room <= 0
      ? `A galeria já tem ${MAX_IMAGES} imagens.`
      : `Só cabem mais ${limits.room} ${limits.room === 1 ? "imagem" : "imagens"} na galeria.`;
  }
  if (files.some((file) => !IMAGE_TYPES.includes(file.type))) {
    return "Escolha imagens JPG, PNG ou WebP.";
  }
  if (files.some((file) => file.size > limits.maxBytes)) {
    return `Cada imagem pode ter até ${limits.maxBytes / MB} MB.`;
  }
  return undefined;
}

interface UploaderProps {
  projectId: string;
  /** False when the server has no upload storage, or the project cannot be edited now. */
  enabled: boolean;
}

/** One picker shared by the logo and the gallery. */
function usePicker(
  route: "projectLogo" | "projectImage",
  projectId: string,
  limits: () => { maxBytes: number; room: number },
) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const { startUpload, isUploading } = useUploadThing(route, {
    onClientUploadComplete: () => {
      router.refresh();
    },
    onUploadError: (uploadError) => {
      setError(uploadError.message || "Não foi possível enviar. Tente outra vez.");
    },
  });
  const field = (
    <input
      ref={input}
      type="file"
      accept={IMAGE_TYPES.join(",")}
      multiple={route === "projectImage"}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(event) => {
        const files = [...(event.target.files ?? [])];
        event.target.value = "";
        if (files.length === 0) {
          return;
        }
        const problem = imagesProblem(files, limits());
        setError(problem);
        if (!problem) {
          void startUpload(files, { projectId });
        }
      }}
    />
  );
  return { field, error, setError, isUploading, open: () => input.current?.click() };
}

interface LogoUploaderProps extends UploaderProps {
  name: string;
  logoUrl: string | null;
}

export function LogoUploader({ projectId, enabled, name, logoUrl }: LogoUploaderProps) {
  const picker = usePicker("projectLogo", projectId, () => ({ maxBytes: 2 * MB, room: 1 }));
  const [removing, startRemoving] = useTransition();
  const busy = picker.isUploading || removing;

  return (
    <div className="flex items-center gap-4">
      <ProjectLogo name={name || "?"} logoUrl={logoUrl} className="size-20 text-4xl" />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {picker.field}
          <Button type="button" variant="outline" disabled={!enabled || busy} onClick={picker.open}>
            <HugeiconsIcon
              icon={picker.isUploading ? Loading03Icon : Image01Icon}
              className={picker.isUploading ? "animate-spin" : undefined}
            />
            {picker.isUploading ? "A enviar…" : logoUrl ? "Mudar logótipo" : "Enviar logótipo"}
          </Button>
          {logoUrl && (
            <Button
              type="button"
              variant="ghost"
              disabled={!enabled || busy}
              onClick={() => {
                picker.setError(undefined);
                startRemoving(async () => {
                  await removeLogo(projectId);
                });
              }}
            >
              <HugeiconsIcon icon={Delete02Icon} />
              Remover logótipo
            </Button>
          )}
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {picker.error ? (
            <span className="font-medium text-destructive">{picker.error}</span>
          ) : (
            "Opcional. JPG, PNG ou WebP, quadrado, até 2 MB."
          )}
        </p>
      </div>
    </div>
  );
}

interface GalleryUploaderProps extends UploaderProps {
  images: { id: string; url: string }[];
}

export function GalleryUploader({ projectId, enabled, images }: GalleryUploaderProps) {
  const room = MAX_IMAGES - images.length;
  const picker = usePicker("projectImage", projectId, () => ({ maxBytes: 4 * MB, room }));
  const [changing, startChanging] = useTransition();
  const busy = picker.isUploading || changing;

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} className="flex flex-col gap-1.5">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded through Plura */}
                <img
                  src={image.url}
                  alt={`Imagem ${index + 1} da galeria`}
                  className="aspect-video w-full rounded-lg border bg-muted object-cover"
                />
                {index === 0 && (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-navy px-2 py-0.5 text-xs font-semibold text-ivory">
                    Capa
                  </span>
                )}
              </div>
              <div className="flex gap-1">
                {index > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={!enabled || busy}
                    onClick={() => {
                      startChanging(async () => {
                        await makeCover(image.id);
                      });
                    }}
                  >
                    <HugeiconsIcon icon={StarIcon} />
                    Tornar capa
                    <span className="sr-only"> a imagem {index + 1}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!enabled || busy}
                  onClick={() => {
                    startChanging(async () => {
                      await removeImage(image.id);
                    });
                  }}
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                  Remover
                  <span className="sr-only"> a imagem {index + 1}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {picker.field}
        <Button
          type="button"
          variant="outline"
          disabled={!enabled || busy || room <= 0}
          onClick={picker.open}
        >
          <HugeiconsIcon
            icon={picker.isUploading ? Loading03Icon : Image01Icon}
            className={picker.isUploading ? "animate-spin" : undefined}
          />
          {picker.isUploading ? "A enviar…" : "Adicionar imagens"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {picker.error ? (
            <span className="font-medium text-destructive">{picker.error}</span>
          ) : (
            `${images.length} de ${MAX_IMAGES}. A primeira é a capa. JPG, PNG ou WebP, até 4 MB cada.`
          )}
        </p>
      </div>
    </div>
  );
}
