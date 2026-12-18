import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { AnnouncementRow } from "@/features/announcements/announcement-row";
import { supportContext, weekAnnouncementPage } from "@/features/announcements/queries";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { closedWeeks, ensureWeeksClosed } from "@/features/ranking/queries";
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
    <section id="semanas">
      <h2 className="font-heading text-lg font-bold tracking-tight">{t("Semanas anteriores")}</h2>
      {weeks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Ainda não fechou nenhuma semana com anúncios.")}
        </p>
      ) : (
        <ul className="-mx-2 mt-2">
          {weeks.map(({ week, winner }) => (
            <li key={week.key}>
              <Link
                href={`/ranking/${week.key}`}
                className="block rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="block font-medium">{weekTitle(week, locale)}</span>
                {winner && (
                  <span className="block text-muted-foreground">
                    {t("1.º ")}
                    {winner}
                  </span>
                )}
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
    <section>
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
  const context = await supportContext(announcements.map((announcement) => announcement.id));
  return (
    <>
      <header>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          {t("Ranking da semana")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {weekTitle(week, locale)}: {weekDates(week, locale)}. {t("Fecha daqui a")}{" "}
          {timeLeft(week, new Date(), locale)}, {t(RANKING_TIME_ZONE_LABEL)}.
        </p>
      </header>
      {announcements.length === 0 ? (
        <div className="rounded-xl border border-dashed px-5 py-10 text-center text-muted-foreground">
          <p>{t("Ainda ninguém anunciou esta semana. O primeiro anúncio abre o ranking.")}</p>
        </div>
      ) : (
        <ol className="flex flex-col">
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
            <Rules />
            <Suspense fallback={null}>
              <Past searchParams={searchParams} />
            </Suspense>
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
