import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";

import { Avatar } from "@/components/avatar";
import { VerifiedBadge } from "@/components/badge/verified-badge";
import { JsonLd } from "@/components/json-ld";
import { Link } from "@/components/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HeadingSkeleton, Loading, RowsSkeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { WelcomeBanner } from "@/components/welcome-banner";
import { AnnouncementRow } from "@/features/announcements/announcement-row";
import { supportContext, weekAnnouncements } from "@/features/announcements/queries";
import { CommentCount } from "@/features/comments/comment-count";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { savedAmong } from "@/features/favorites/queries";
import { FeaturedSection } from "@/features/featured/display";
import { FeaturedMark } from "@/features/featured/mark";
import { featuredAmong, runningFeatured } from "@/features/featured/queries";
import { ensureFeaturesClosed } from "@/features/featured/store";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { publicTraffic } from "@/features/metrics/queries";
import { labelOf, requestOptions } from "@/features/projects/options";
import { ProjectCard } from "@/features/projects/project-card";
import { ProjectRow } from "@/features/projects/project-row";
import {
  firstMembers,
  homeProjects,
  memberCount,
  projectCounts,
  type ProjectRowData,
} from "@/features/projects/queries";
import { exploreHref } from "@/features/projects/search";
import { CarouselSlot } from "@/features/promotions/display";
import { ClosedList } from "@/features/ranking/closed-list";
import { HomeRankingTabs } from "@/features/ranking/home-ranking-tabs";
import { ensureWeeksClosed, lastWinners } from "@/features/ranking/queries";
import { RANKING_TIME_ZONE_LABEL, timeLeft, weekDates, weekTitle } from "@/features/ranking/week";
import type { RatingSummary } from "@/features/ratings/rules";
import { projectRatings } from "@/features/ratings/store";
import { type VoteContext, voteContext } from "@/features/votes/queries";
import { VoteControl } from "@/features/votes/vote-control";
import { categoryName } from "@/lib/categories";
import { pageMeta, site } from "@/lib/seo";
import { siteGraph } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

function ProjectSection({
  title,
  projects,
  ranked = false,
  context,
  saved,
  featured,
  ratings,
  more,
}: {
  title: string;
  projects: ProjectRowData[];
  /** Numbered: the order is the ranking by votes. */
  ranked?: boolean;
  context: VoteContext;
  /** The projects of this list the person looking has saved. */
  saved: Set<string>;
  /** The projects of this list that are in the featured spaces right now. */
  featured: Set<string>;
  ratings: ReadonlyMap<string, RatingSummary>;
  /** A link beside the title to the rest of the list. */
  more?: { href: string; label: string };
}) {
  const List = ranked ? "ol" : "ul";
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="font-heading text-2xl font-bold tracking-tight">{title}</h2>
        {more && (
          <Button asChild variant="ghost" size="sm" className="-mr-2.5">
            <Link href={more.href}>
              {more.label}
              <HugeiconsIcon icon={ArrowRight01Icon} />
            </Link>
          </Button>
        )}
      </div>
      <List
        className={cn(
          "mt-4",
          ranked
            ? "divide-y rounded-2xl border bg-card px-4 sm:px-5"
            : "grid gap-3 sm:grid-cols-2 sm:gap-4",
        )}
      >
        {projects.map((project, index) => {
          const vote = (
            <VoteControl
              projectId={project.id}
              projectName={project.name}
              score={project.upvotes}
              vote={context.votes.get(project.id) ?? 0}
              own={context.ownProjects.has(project.id)}
            />
          );
          const rating = ratings.get(project.id);
          const sponsored = featured.has(project.id);
          return (
            <li key={project.id} className="min-w-0">
              {ranked ? (
                <ProjectRow
                  project={project}
                  rating={rating}
                  rank={index + 1}
                  featured={sponsored}
                  vote={vote}
                />
              ) : (
                <ProjectCard
                  project={project}
                  href={project.slug ? `/projectos/${project.slug}` : undefined}
                  rating={rating}
                  aside={sponsored && <FeaturedMark />}
                  vote={
                    <>
                      {project.ownerId !== context.viewerId && (
                        <FavoriteButton
                          projectId={project.id}
                          projectName={project.name}
                          saved={saved.has(project.id)}
                          className="flex"
                        />
                      )}
                      <CommentCount slug={project.slug} count={project.commentCount} />
                      {vote}
                    </>
                  }
                  layout="tile"
                />
              )}
            </li>
          );
        })}
      </List>
    </section>
  );
}

async function Projects() {
  const locale = await publicLocale();
  const t = translations(locale);

  await Promise.all([ensureWeeksClosed(), ensureFeaturesClosed()]);
  const [{ top, recent, demos }, winners, { week, announcements }, featuredNow] = await Promise.all(
    [homeProjects(), lastWinners(), weekAnnouncements(3), runningFeatured({ take: 3 })],
  );
  if (recent.length === 0 && demos.length === 0 && !winners) {
    return (
      <section className="rounded-2xl border border-dashed px-5 py-14 text-center">
        <h2 className="font-heading text-xl font-bold">{t("Ainda não há projectos publicados")}</h2>
        <p className="mx-auto mt-1 max-w-md text-muted-foreground">
          {t("A Plura está a começar. O primeiro projecto pode ser o seu.")}
        </p>
        <Button asChild className="mt-5">
          <Link href="/projectos/meus">{t("Publicar projecto")}</Link>
        </Button>
      </section>
    );
  }
  const ids = [...new Set([...top, ...recent, ...demos].map((project) => project.id))];
  const [context, saved, supports, featured, ratings] = await Promise.all([
    voteContext(ids),
    savedAmong([...recent, ...demos].map(({ id }) => id)),
    supportContext(announcements.map((announcement) => announcement.id)),
    featuredAmong(ids),
    projectRatings(ids),
  ]);
  return (
    <>
      {recent.length > 0 && (
        <ProjectSection
          title={t("Publicados recentemente")}
          projects={recent}
          context={context}
          saved={saved}
          featured={featured}
          ratings={ratings}
          more={{ href: "/projectos", label: t("Ver todos os projectos") }}
        />
      )}
      <FeaturedSection items={featuredNow} />
      <HomeRankingTabs
        current={
          <>
            <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <div>
                <h2 className="font-heading text-xl font-bold tracking-tight">
                  {winners ? weekTitle(week, locale) : t("Ranking da semana")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("Os anúncios de ")}
                  {weekDates(week, locale)}
                  {t(", pela ordem dos apoios. Fecha daqui a")} {timeLeft(week, new Date(), locale)}
                  , {t(RANKING_TIME_ZONE_LABEL)}.
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/ranking">
                  {t("Ver ranking")}
                  <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
                </Link>
              </Button>
            </header>
            {announcements.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed px-4 py-4">
                <p className="text-sm text-muted-foreground">
                  {t("Ainda ninguém anunciou esta semana. O primeiro anúncio abre o ranking.")}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link href="/projectos/meus">{t("Anunciar uma novidade")}</Link>
                </Button>
              </div>
            ) : (
              <ol className="mt-3 divide-y rounded-xl border px-3 sm:px-4">
                {announcements.map((announcement, index) => (
                  <li key={announcement.id}>
                    <AnnouncementRow
                      announcement={announcement}
                      context={supports}
                      rank={index + 1}
                    />
                  </li>
                ))}
              </ol>
            )}
          </>
        }
        winners={
          winners ? (
            <>
              <header className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div>
                  <h2 className="font-heading text-xl font-bold tracking-tight">
                    {t("Vencedores da ")}
                    {weekTitle(winners.week, locale).toLowerCase()}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {weekDates(winners.week, locale)}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/ranking/${winners.week.key}`}>
                    {t("Ver a semana completa")}
                    <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
                  </Link>
                </Button>
              </header>
              <ClosedList entries={winners.entries} />
            </>
          ) : undefined
        }
      />
      {top.length > 0 && (
        <ProjectSection
          title={t("Os mais apoiados de sempre")}
          projects={top}
          ranked
          context={context}
          saved={saved}
          featured={featured}
          ratings={ratings}
          more={{ href: exploreHref({ ordem: "apoiados" }), label: t("Ver todos por apoios") }}
        />
      )}
      {demos.length > 0 && (
        <ProjectSection
          title={t("Projectos de demonstração")}
          projects={demos}
          context={context}
          saved={saved}
          featured={featured}
          ratings={ratings}
        />
      )}
    </>
  );
}

function SideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="font-heading text-lg font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

const sideLink =
  "flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

async function Sidebar() {
  const locale = await publicLocale();
  const t = translations(locale);

  const [counts, members, people, traffic] = await Promise.all([
    projectCounts(),
    memberCount(),
    firstMembers(5),
    publicTraffic(),
  ]);
  const top = (map: Map<string, number>, take: number) =>
    [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, take);
  const stats = [
    {
      label: counts.total === 1 ? "projecto publicado" : "projectos publicados",
      value: counts.total,
    },
    { label: members === 1 ? "membro" : "membros", value: members },
    {
      label: counts.provinces.size === 1 ? "província com projectos" : "províncias com projectos",
      value: counts.provinces.size,
    },
    {
      label: counts.countries.size === 1 ? "país da diáspora" : "países da diáspora",
      value: counts.countries.size,
    },
    { label: traffic.visits === 1 ? "visita à Plura" : "visitas à Plura", value: traffic.visits },
    {
      label:
        traffic.countries === 1 ? "país de origem das visitas" : "países de origem das visitas",
      value: traffic.countries,
    },
  ];
  const requests = top(counts.requests, 6);
  const categories = top(counts.categories, 8);

  return (
    <>
      {categories.length > 0 && (
        <SideSection title={t("Categorias com mais projectos")}>
          <ul className="-mx-2 mt-2">
            {categories.map(([key, count]) => (
              <li key={key}>
                <Link href={`/projectos/categorias/${key}`} className={sideLink}>
                  {t(categoryName(key) ?? key)}
                  <span className="text-muted-foreground tabular-nums">
                    {count}
                    <span className="sr-only"> {count === 1 ? t("projecto") : t("projectos")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm">
            <Link href="/projectos/categorias" className="font-medium underline underline-offset-4">
              {t("Todas as categorias")}
            </Link>
          </p>
        </SideSection>
      )}

      <SideSection title={t("A Plura em números")}>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <div key={t(stat.label)} className="rounded-xl bg-muted/55 px-3 py-2.5">
              {/* The number is read first, as it is seen. */}
              <dd className="font-heading text-2xl font-extrabold tabular-nums">
                {stat.value.toLocaleString(locale === "en" ? "en-GB" : "pt-PT")}
              </dd>
              <dt className="text-xs leading-4 text-muted-foreground">{t(stat.label)}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm">
          <Link href="/mapa" className="font-medium underline underline-offset-4">
            {t("Ver no mapa")}
          </Link>
        </p>
      </SideSection>

      {requests.length > 0 && (
        <SideSection title={t("O que os projectos procuram")}>
          <ul className="-mx-2 mt-2">
            {requests.map(([key, count]) => (
              <li key={key}>
                <Link href={exploreHref({ procura: key })} className={sideLink}>
                  {t(labelOf(requestOptions, key) ?? key)}
                  <span className="text-muted-foreground tabular-nums">
                    {count}
                    <span className="sr-only"> {count === 1 ? t("projecto") : t("projectos")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </SideSection>
      )}

      {people.length > 0 && (
        <SideSection title={t("Primeiros membros")}>
          <ol className="-mx-2 mt-2">
            {people.map((person) => (
              <li key={person.memberNumber}>
                <Link href={`/@${person.username}`} className={sideLink}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={person.name} image={person.image} className="size-8 text-sm" />
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium">{person.name}</span>
                      {person.verified && <VerifiedBadge className="size-4" />}
                    </span>
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    <span className="sr-only">{t("membro ")}</span>
                    {t("n.º ")}
                    {person.memberNumber}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </SideSection>
      )}
    </>
  );
}

const pulse = "animate-pulse rounded-2xl bg-muted/60";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t(site.title),
    description: t(site.description),
    path: "/",
    absoluteTitle: true,
  });
}

export default async function Home() {
  const t = await getTranslations();

  return (
    <div className="min-h-dvh">
      <JsonLd data={siteGraph()} />
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        <WelcomeBanner />
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="flex min-w-0 flex-col gap-8">
            <Suspense
              fallback={
                <Loading className="flex min-h-[32rem] flex-col gap-5">
                  <HeadingSkeleton />
                  <RowsSkeleton rows={5} />
                </Loading>
              }
            >
              <Projects />
            </Suspense>
            <Suspense fallback={null}>
              <CarouselSlot />
            </Suspense>
          </div>
          <aside aria-label={t("Sobre a comunidade")} className="flex min-w-0 flex-col gap-4">
            <Suspense fallback={<div aria-hidden="true" className={`h-96 ${pulse}`} />}>
              <Sidebar />
            </Suspense>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
