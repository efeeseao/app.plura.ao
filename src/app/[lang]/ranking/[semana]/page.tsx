import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { Button } from "@/components/ui/button";
import { formatLocale, localizedHref } from "@/features/i18n/locale";
import { publicLocale, translations } from "@/features/i18n/server";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ClosedList } from "@/features/ranking/closed-list";
import { ClosedPodium } from "@/features/ranking/closed-podium";
import { closedRanking, ensureWeeksClosed } from "@/features/ranking/queries";
import { RankingHeader } from "@/features/ranking/ranking-header";
import {
  nextWeek,
  previousWeek,
  RANKING_TIME_ZONE_LABEL,
  weekDates,
  weekFromKey,
  weekOf,
  weekTitle,
} from "@/features/ranking/week";
import { pageNumber } from "@/lib/pagination";
import { hiddenFromSearch, pageMeta } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/ranking/[semana]">): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);

  const { semana } = await params;
  const week = weekFromKey(semana);
  if (!week) {
    return { title: t("Semana não encontrada · Plura"), ...hiddenFromSearch };
  }
  return pageMeta({
    locale,
    title: t`Ranking da ${weekTitle(week, locale).toLowerCase()}`,
    description: t`Os anúncios mais apoiados na Plura de ${weekDates(week, locale)}.`,
    path: `/ranking/${week.key}`,
  });
}

const dateTime = (locale: string) =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Luanda",
  });

async function Week({ params, searchParams }: PageProps<"/[lang]/ranking/[semana]">) {
  const locale = await publicLocale();
  const t = translations(locale);

  const { semana } = await params;
  const week = weekFromKey(semana);
  if (!week) {
    notFound();
  }
  // Before the clock is read: this also tells Next.js the page is made per request.
  await ensureWeeksClosed();
  const current = weekOf(new Date());
  // The week in progress has one address: the live ranking.
  if (week.key === current.key) {
    redirect(localizedHref("/ranking", locale));
  }
  if (week.start.getTime() > current.start.getTime()) {
    notFound();
  }
  const search = await searchParams;
  const ranking = await closedRanking(week.key, pageNumber(search));
  const entries = ranking?.entries ?? [];
  const podium = entries.filter(({ rank }) => rank <= 3);
  const standings = entries.filter(({ rank }) => rank > 3);
  const before = previousWeek(week);
  const after = nextWeek(week);
  return (
    <>
      <RankingHeader
        title={t`Ranking da ${weekTitle(week, locale).toLowerCase()}`}
        period={weekDates(week, locale)}
        status={t("Semana encerrada")}
      >
        {ranking && (
          <div className="space-y-1 rounded-xl bg-muted/60 px-4 py-3 text-sm">
            <p className="font-semibold tabular-nums">
              {ranking.total === 1
                ? t("1 anúncio classificado")
                : t`${ranking.total.toLocaleString(formatLocale(locale))} anúncios classificados`}
            </p>
            <p className="text-muted-foreground">
              {t("Fechada em")}{" "}
              <time dateTime={ranking.closedAt.toISOString()}>
                {dateTime(formatLocale(locale)).format(ranking.closedAt)}
              </time>
              {" · "}
              {t(RANKING_TIME_ZONE_LABEL)}
            </p>
          </div>
        )}
      </RankingHeader>
      <nav aria-label={t("Outras semanas")} className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" size="lg">
          <Link href={`/ranking/${before.key}`}>
            <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden />
            {t("Semana anterior")}
          </Link>
        </Button>
        {after.key !== current.key && (
          <Button asChild variant="outline" size="lg">
            <Link href={`/ranking/${after.key}`}>
              {t("Semana seguinte")}
              <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
            </Link>
          </Button>
        )}
        <Button asChild variant="ghost" size="lg" className="sm:ml-auto">
          <Link href="/ranking">{t("Semana em curso")}</Link>
        </Button>
      </nav>
      <div id="resultados" className="scroll-mt-6 space-y-6">
        {podium.length > 0 && <ClosedPodium entries={podium} locale={locale} />}
        {standings.length > 0 && (
          <section aria-labelledby="classificacao">
            <h2 id="classificacao" className="mb-3 font-heading text-xl font-bold">
              {t("Classificação")}
            </h2>
            <ClosedList entries={standings} />
          </section>
        )}
        {entries.length === 0 && (
          <p className="rounded-2xl border border-dashed bg-card px-5 py-10 text-center text-muted-foreground">
            {t("Nesta semana não houve anúncios no ranking.")}
          </p>
        )}
        {ranking && (
          <ListPagination
            path={`/ranking/${week.key}`}
            params={search}
            pagination={ranking}
            anchor="resultados"
            label={t("Páginas do ranking da semana")}
          />
        )}
      </div>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/[lang]/ranking/[semana]">) {
  return (
    <ProjectShell>
      <div className="flex flex-col gap-6">
        <Suspense fallback={<ProjectFallback />}>
          <Week params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </ProjectShell>
  );
}
