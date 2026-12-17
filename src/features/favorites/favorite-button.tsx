"use client";

import { Bookmark02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { setFavorite } from "@/features/favorites/actions";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  projectId: string;
  projectName: string;
  saved: boolean;
  /** "box" sits beside the votes in a list; "button" is the one on the project's page. */
  variant?: "box" | "button";
}

/** Saves a project to the person's private list, or takes it off. */
export function FavoriteButton({
  projectId,
  projectName,
  saved,
  variant = "box",
}: FavoriteButtonProps) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(saved);
  // The page can come back with another answer, as it does after signing in.
  const [given, setGiven] = useState(saved);
  if (given !== saved) {
    setGiven(saved);
    setIsSaved(saved);
  }
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !isSaved;
    setError(undefined);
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
        setError(result.error);
      }
    });
  };
  const label = isSaved
    ? `Retirar ${projectName} dos favoritos`
    : `Guardar ${projectName} nos favoritos`;

  if (variant === "button") {
    return (
      <>
        <Button
          type="button"
          variant="outline"
          aria-pressed={isSaved}
          aria-label={label}
          disabled={pending}
          className={cn(isSaved && "border-foreground/40 bg-lime/30 hover:bg-lime/40")}
          onClick={toggle}
        >
          <HugeiconsIcon icon={Bookmark02Icon} />
          {isSaved ? "Guardado" : "Guardar"}
        </Button>
        <p role="alert" className="w-full text-sm font-medium text-destructive empty:hidden">
          {error}
        </p>
      </>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={label}
      title={error ?? (isSaved ? "Nos seus favoritos" : "Guardar nos favoritos")}
      disabled={pending}
      className={cn(
        "relative z-10 hidden h-[5.125rem] w-12 shrink-0 items-center justify-center rounded-xl border bg-background text-muted-foreground outline-none hover:border-foreground/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex",
        isSaved && "border-foreground/40 bg-lime/30 text-foreground",
        error && "border-destructive",
      )}
      onClick={toggle}
    >
      <HugeiconsIcon icon={Bookmark02Icon} className="size-5" aria-hidden="true" />
    </button>
  );
}
