"use client";

import { Bookmark02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setFavorite } from "@/features/favorites/actions";
import { useTranslations } from "@/features/i18n/use-translations";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  projectId: string;
  projectName: string;
  saved: boolean;
  /** "box" sits beside the votes in a list; "button" is the one on the project's page. */
  variant?: "box" | "button";
  className?: string;
}

/** Saves a project to the person's private list, or takes it off. */
export function FavoriteButton({
  projectId,
  projectName,
  saved,
  variant = "box",
  className,
}: FavoriteButtonProps) {
  const t = useTranslations();

  const router = useRouter();
  const [isSaved, setIsSaved] = useState(saved);
  // The page can come back with another answer, as it does after signing in.
  const [given, setGiven] = useState(saved);
  if (given !== saved) {
    setGiven(saved);
    setIsSaved(saved);
  }
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !isSaved;
    setIsSaved(next);
    startTransition(async () => {
      const result = await setFavorite({ projectId, saved: next });
      if (result.ok) {
        setIsSaved(result.saved);
        return;
      }
      setIsSaved(!next);
      if ("goTo" in result) {
        router.push(result.goTo);
      } else {
        toast.error(t(result.error));
      }
    });
  };
  const label = isSaved
    ? t`Retirar ${projectName} dos favoritos`
    : t`Guardar ${projectName} nos favoritos`;

  if (variant === "button") {
    return (
      <Button
        type="button"
        variant="outline"
        aria-pressed={isSaved}
        aria-label={label}
        disabled={pending}
        className={cn(isSaved && "border-foreground/40 bg-lime/30 hover:bg-lime/40", className)}
        onClick={toggle}
      >
        <HugeiconsIcon icon={Bookmark02Icon} />
        {isSaved ? t("Guardado") : t("Guardar")}
      </Button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={label}
      title={isSaved ? t("Nos seus favoritos") : t("Guardar nos favoritos")}
      disabled={pending}
      className={cn(
        "relative z-10 hidden size-9 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground outline-none hover:border-foreground/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex",
        isSaved && "border-foreground/40 bg-lime/30 text-foreground",
        className,
      )}
      onClick={toggle}
    >
      <HugeiconsIcon icon={Bookmark02Icon} className="size-4" aria-hidden="true" />
    </button>
  );
}
