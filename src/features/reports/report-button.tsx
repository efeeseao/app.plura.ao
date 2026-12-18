"use client";

import { Flag02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTranslations } from "@/features/i18n/use-translations";
import { sendReport } from "@/features/reports/actions";
import { NOTE_MAX, reasonsFor, type ReportTarget } from "@/features/reports/reasons";

interface ReportButtonProps {
  targetType: ReportTarget;
  targetId: string;
  signedIn: boolean;
  /** Where someone without a finished account goes first. */
  signInHref: string;
}

const subject = { project: "este projecto", profile: "este perfil" } as const;

/** Tells the team a project or a profile breaks the rules. The form opens in a dialog. */
export function ReportButton({ targetType, targetId, signedIn, signInHref }: ReportButtonProps) {
  const t = useTranslations();

  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(undefined);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="ghost">
          <HugeiconsIcon icon={Flag02Icon} />
          {t("Denunciar")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t`Denunciar ${t(subject[targetType])}`}</DialogTitle>
          <DialogDescription>
            {t(
              "Diga à equipa da Plura o que está errado. Quem é denunciado não sabe quem denunciou.",
            )}
          </DialogDescription>
        </DialogHeader>
        {!signedIn ? (
          <p className="text-sm">
            <Link href={signInHref} className="font-medium underline underline-offset-4">
              {t("Entre na sua conta")}
            </Link>{" "}
            {t`para denunciar ${t(subject[targetType])}.`}
          </p>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              setError(undefined);
              startTransition(async () => {
                const result = await sendReport({ targetType, targetId, reason, note });
                if (result.ok) {
                  toast.success(
                    t`Denúncia enviada. A equipa da Plura vai ver ${t(subject[targetType])}.`,
                  );
                  setOpen(false);
                  setReason("");
                  setNote("");
                } else {
                  // Shown here and not as a toast: an open dialog hides the rest of the page from screen readers.
                  setError(t(result.error));
                }
              });
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-reason`}>{t("Porque denuncia?")}</Label>
              <select
                id={`${id}-reason`}
                required
                value={reason}
                className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                onChange={(event) => {
                  setReason(event.currentTarget.value);
                }}
              >
                <option value="">{t("Escolha um motivo")}</option>
                {reasonsFor(targetType).map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-note`}>
                {t("O que se passa")}
                {reason === "other" ? "" : t(" (opcional)")}
              </Label>
              <Textarea
                id={`${id}-note`}
                rows={3}
                maxLength={NOTE_MAX}
                required={reason === "other"}
                value={note}
                placeholder={t("Só a equipa da Plura lê isto.")}
                onChange={(event) => {
                  setNote(event.currentTarget.value);
                }}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("Cancelar")}
                </Button>
              </DialogClose>
              <Button type="submit" pending={pending}>
                {t("Enviar denúncia")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
