import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { Button } from "@/components/ui/button";
import { AnnouncementRow } from "@/features/announcements/announcement-row";
import { supportContext, weekAnnouncementPage } from "@/features/announcements/queries";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ClosedList } from "@/features/ranking/closed-list";
import { closedWeeks, ensureWeeksClosed, lastWinners } from "@/features/ranking/queries";
import { RankingHeader } from "@/features/ranking/ranking-header";
import { RANKING_TIME_ZONE_LABEL, timeLeft, weekDates, weekTitle } from "@/features/ranking/week";
import { pageNumber } from "@/lib/pagination";
import { WEEKLY_BADGE_MIN_UPVOTES } from "@/lib/project-badges";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Ranking semanal"),
    description: t(
      "Os projectos que anunciaram esta semana na Plura, pela ordem dos apoios da comunidade, e as semanas anteriores.",
    ),
    path: "/ranking",
  });
}

async function Past({ searchParams }: Pick<PageProps<"/[lang]/ranking">, "searchParams">) {
  const locale = await publicLocale();
  const t = translations(locale);

  const params = await searchParams;
  const result = await closedWeeks(pageNumber(params, "pagina-semanas"));
  const weeks = result.items;
  return (
    <section id="semanas" className="scroll-mt-6 rounded-2xl border bg-card p-4 sm:p-5">
      <h2 className="font-heading text-lg font-bold tracking-tight">{t("Semanas anteriores")}</h2>
      {weeks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Ainda não fechou nenhuma semana com anúncios.")}
        </p>
      ) : (
        <ul className="mt-3 divide-y">
          {weeks.map(({ week, winner }) => (
            <li key={week.key}>
              <Link
                href={`/ranking/${week.key}`}
                className="flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="min-w-0">
                  <span className="block font-semibold">{weekTitle(week, locale)}</span>
                  {winner && (
                    <span className="block break-words text-muted-foreground">
                      {t("1.º ")}
                      {winner}
                    </span>
                  )}
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ListPagination
        path="/ranking"
        params={params}
        pagination={result}
        pageKey="pagina-semanas"
        label={t("Páginas de semanas anteriores")}
        anchor="semanas"
      />
    </section>
  );
}

async function Rules() {
  const t = await getTranslations();

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-5">
      <h2 className="font-heading text-lg font-bold tracking-tight">{t("Como funciona")}</h2>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-pretty text-muted-foreground">
        <li>
          {t(
            "Entra quem anuncia: um projecto publicado concorre na semana em que faz um anúncio, de segunda a domingo, ",
          )}
          {t(RANKING_TIME_ZONE_LABEL)}. {t("Um por semana.")}
        </li>
        <li>
          {t(
            "A ordem são os apoios ao anúncio, que partem do zero para todos. Em caso de empate, ganha quem anunciou primeiro.",
          )}
        </li>
        <li>
          {t(
            "Apoiar um anúncio é diferente de votar no projecto: os votos do projecto não contam aqui.",
          )}
        </li>
        <li>
          {t("No fecho, os dez primeiros ganham um distintivo, desde que tenham pelo menos")}{" "}
          {WEEKLY_BADGE_MIN_UPVOTES}
          {t(" apoios.")}
        </li>
        <li>{t("Uma semana fechada não volta a mudar, e os apoios fecham com ela.")}</li>
      </ul>
    </section>
  );
}

async function Live({ searchParams }: Pick<PageProps<"/[lang]/ranking">, "searchParams">) {
  const locale = await publicLocale();
  const t = translations(locale);

  await ensureWeeksClosed();
  const params = await searchParams;
  const { week, ranking } = await weekAnnouncementPage(pageNumber(params));
  const announcements = ranking.items;
  const [context, previous] = await Promise.all([
    supportContext(announcements.map((announcement) => announcement.id)),
    ranking.total === 0 ? lastWinners() : null,
  ]);
  return (
    <>
      <RankingHeader
        title={t("Ranking da semana")}
        period={weekDates(week, locale)}
        status={t("Semana em curso")}
        live
      >
        <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          {t("Fecha daqui a")}{" "}
          <strong className="font-semibold text-foreground">
            {timeLeft(week, new Date(), locale)}
          </strong>
          {" · "}
          {t(RANKING_TIME_ZONE_LABEL)}
        </p>
      </RankingHeader>
      {announcements.length === 0 ? (
        <>
          <section className="rounded-2xl border border-dashed p-5">
            <h2 className="font-heading text-lg font-bold">{t("Sem anúncios esta semana")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("O primeiro anúncio abre o ranking.")}
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/anuncios">{t("Ver anúncios")}</Link>
            </Button>
          </section>
          {previous && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-xl font-bold">{t("Último ranking fechado")}</h2>
                <Button asChild variant="ghost">
                  <Link href={`/ranking/${previous.week.key}`}>{t("Ver a semana completa")}</Link>
                </Button>
              </div>
              <ClosedList entries={previous.entries} />
            </section>
          )}
        </>
      ) : (
        <section aria-labelledby="classificacao">
          <h2 id="classificacao" className="mb-3 font-heading text-xl font-bold">
            {t("Classificação")}
          </h2>
          <ol start={ranking.skip + 1} className="divide-y rounded-2xl border bg-card px-3 sm:px-4">
            {announcements.map((announcement, index) => (
              <li key={announcement.id}>
                <AnnouncementRow
                  announcement={announcement}
                  context={context}
                  rank={ranking.skip + index + 1}
                />
              </li>
            ))}
          </ol>
        </section>
      )}
      <ListPagination
        path="/ranking"
        params={params}
        pagination={ranking}
        label={t("Páginas do ranking da semana")}
      />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[lang]/ranking">) {
  const t = await getTranslations();

  return (
    <ProjectShell>
      <Columns
        asideLabel={t("Sobre o ranking")}
        aside={
          <>
            <Suspense fallback={null}>
              <Past searchParams={searchParams} />
            </Suspense>
            <Rules />
          </>
        }
      >
        <Suspense fallback={<ProjectFallback />}>
          <Live searchParams={searchParams} />
        </Suspense>
      </Columns>
    </ProjectShell>
  );
}
