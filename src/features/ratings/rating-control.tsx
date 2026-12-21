"use client";

import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTranslations } from "@/features/i18n/use-translations";
import { setRating } from "@/features/ratings/actions";
import { RatingSummaryText } from "@/features/ratings/rating-summary";
import {
  MAX_RATING_COMMENT_LENGTH,
  type RatingSummary,
  starOptions,
  type Stars,
} from "@/features/ratings/rules";
import { cn } from "@/lib/utils";

export function RatingControl({
  projectId,
  initialStars,
  initialComment = "",
  initialSummary,
}: {
  projectId: string;
  initialStars: number | null;
  initialComment?: string;
  initialSummary: RatingSummary;
}) {
  const t = useTranslations();

  const router = useRouter();
  const commentId = useId();
  const [saved, setSaved] = useState(initialStars);
  const [savedComment, setSavedComment] = useState(initialComment);
  const [comment, setComment] = useState(initialComment);
  const [selected, setSelected] = useState<Stars | null>(
    starOptions.find((stars) => stars === initialStars) ?? null,
  );
  const [summary, setSummary] = useState(initialSummary);
  const [pending, startTransition] = useTransition();
  const changed = selected !== null && (selected !== saved || comment.trim() !== savedComment);

  function save(stars: Stars | null) {
    const text = stars === null ? "" : comment.trim();
    startTransition(async () => {
      try {
        const result = await setRating({ projectId, stars, comment: text });
        if (result.ok) {
          setSaved(stars);
          setSelected(stars);
          setSavedComment(text);
          setComment(text);
          setSummary(result.summary);
          toast.success(stars === null ? t("Avaliação retirada.") : t("Avaliação guardada."));
        } else if ("goTo" in result && result.goTo) {
          router.push(result.goTo);
        } else {
          toast.error(t(result.error));
        }
      } catch {
        toast.error(t("Não foi possível guardar a avaliação. Tente outra vez."));
      }
    });
  }

  return (
    <>
      <div role="status">
        <RatingSummaryText {...summary} />
      </div>
      <form
        className="mt-3 border-t pt-3"
        aria-busy={pending}
        onSubmit={(event) => {
          event.preventDefault();
          if (changed) {
            save(selected);
          }
        }}
      >
        <fieldset disabled={pending} className="space-y-2">
          <legend className="text-sm font-medium">{t("A sua avaliação")}</legend>
          <div className="grid max-w-64 grid-cols-5 gap-1">
            {starOptions.map((stars) => (
              <label key={stars}>
                <input
                  type="radio"
                  name="stars"
                  value={stars}
                  checked={selected === stars}
                  onChange={() => {
                    setSelected(stars);
                  }}
                  className="peer sr-only"
                />
                <span className="sr-only">
                  {stars === 1 ? t("1 estrela") : t`${stars} estrelas`}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-center rounded-md border text-muted-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:cursor-default hover:border-yellow-500 hover:text-yellow-500",
                    selected !== null &&
                      stars <= selected &&
                      "border-yellow-500/50 bg-yellow-400/10 text-yellow-600 dark:text-yellow-400",
                  )}
                >
                  <HugeiconsIcon
                    icon={StarIcon}
                    className={cn(
                      "size-5",
                      selected !== null && stars <= selected && "[&_path]:fill-yellow-400",
                    )}
                  />
                </span>
              </label>
            ))}
          </div>
          <div>
            <label htmlFor={commentId} className="text-sm font-medium">
              {t("Comentário privado (opcional)")}
            </label>
            <p id={`${commentId}-ajuda`} className="mt-1 text-sm text-muted-foreground">
              {t("O dono do projecto poderá ler o comentário e receberá uma notificação.")}
            </p>
            <Textarea
              id={commentId}
              aria-describedby={`${commentId}-ajuda`}
              className="mt-2"
              maxLength={MAX_RATING_COMMENT_LENGTH}
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
              }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={!changed}>
              {saved === null ? t("Avaliar") : t("Guardar avaliação")}
            </Button>
            {saved !== null && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  save(null);
                }}
              >
                {t("Retirar avaliação")}
              </Button>
            )}
          </div>
        </fieldset>
      </form>
    </>
  );
}
