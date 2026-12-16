"use client";

import { Camera01Icon, Delete02Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";

import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { removeAvatar } from "@/features/profile/actions";
import { useUploadThing } from "@/features/profile/uploadthing";

export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

/** Why a file cannot be a profile photo, or nothing when it can. Checked again on the server. */
export function avatarProblem(file: { type: string; size: number }): string | undefined {
  if (!AVATAR_TYPES.includes(file.type)) {
    return "Escolha uma imagem JPG, PNG ou WebP.";
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return "A imagem não pode ter mais de 2 MB.";
  }
  return undefined;
}

interface AvatarUploaderProps {
  name: string;
  image: string | null;
  /** False when the server has no upload storage configured. */
  enabled: boolean;
}

export function AvatarUploader({ name, image, enabled }: AvatarUploaderProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const statusId = useId();
  const [error, setError] = useState<string>();
  const [removing, startRemoving] = useTransition();
  const { startUpload, isUploading } = useUploadThing("avatar", {
    onClientUploadComplete: () => {
      router.refresh();
    },
    onUploadError: (uploadError) => {
      setError(uploadError.message || "Não foi possível enviar a fotografia. Tente outra vez.");
    },
  });
  const busy = isUploading || removing;

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} image={image} className="size-20 text-3xl" />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={AVATAR_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) {
                return;
              }
              const problem = avatarProblem(file);
              setError(problem);
              if (!problem) {
                void startUpload([file]);
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={!enabled || busy}
            aria-describedby={statusId}
            onClick={() => input.current?.click()}
          >
            <HugeiconsIcon
              icon={isUploading ? Loading03Icon : Camera01Icon}
              className={isUploading ? "animate-spin" : undefined}
            />
            {isUploading ? "A enviar…" : image ? "Mudar fotografia" : "Enviar fotografia"}
          </Button>
          {image && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setError(undefined);
                startRemoving(async () => {
                  await removeAvatar();
                });
              }}
            >
              <HugeiconsIcon icon={Delete02Icon} />
              Remover
            </Button>
          )}
        </div>
        <p id={statusId} role="status" className="text-sm text-muted-foreground">
          {error ? (
            <span className="font-medium text-destructive">{error}</span>
          ) : enabled ? (
            "JPG, PNG ou WebP, até 2 MB."
          ) : (
            "O envio de fotografias não está configurado neste servidor."
          )}
        </p>
      </div>
    </div>
  );
}
