import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { Loading, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { getTranslations } from "@/features/i18n/server";
import { RatingControl } from "@/features/ratings/rating-control";
import { RatingSummaryText } from "@/features/ratings/rating-summary";
import { readRating } from "@/features/ratings/store";

interface RatingPanelProps {
  projectId: string;
  creatorIds: string[];
  viewer: { id: string; onboarded: boolean } | null;
}

async function RatingContent({ projectId, creatorIds, viewer }: RatingPanelProps) {
  const t = await getTranslations();

  const isCreator = viewer !== null && creatorIds.includes(viewer.id);
  const { summary, own } = await readRating(
    projectId,
    viewer?.onboarded && !isCreator ? viewer.id : undefined,
  );
  if (viewer?.onboarded && !isCreator) {
    return (
      <RatingControl
        key={projectId}
        projectId={projectId}
        initialStars={own?.stars ?? null}
        initialComment={own?.comment ?? ""}
        initialSummary={summary}
      />
    );
  }
  return (
    <>
      <RatingSummaryText {...summary} />
      {isCreator ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Só outras pessoas podem avaliar o seu projecto.")}
        </p>
      ) : (
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link href={viewer ? "/boas-vindas" : "/entrar"}>
            {viewer ? t("Concluir o perfil para avaliar") : t("Entrar para avaliar")}
          </Link>
        </Button>
      )}
    </>
  );
}

export async function RatingPanel(props: RatingPanelProps) {
  const t = await getTranslations();

  return (
    <section aria-labelledby="avaliacoes" className="rounded-2xl border bg-card p-4">
      <h2
        id="avaliacoes"
        className="mb-3 flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-yellow-400/15 text-yellow-700 dark:text-yellow-400">
          <HugeiconsIcon icon={StarIcon} className="size-4.5" aria-hidden />
        </span>
        {t("Avaliações")}
      </h2>
      <Suspense
        fallback={
          <Loading>
            <Skeleton className="h-5 w-36" />
          </Loading>
        }
      >
        <RatingContent {...props} />
      </Suspense>
    </section>
  );
}
