import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Fragment } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { CommentCount } from "@/features/comments/comment-count";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { savedAmong } from "@/features/favorites/queries";
import { FeaturedMark } from "@/features/featured/mark";
import { featuredAmong } from "@/features/featured/queries";
import { getTranslations } from "@/features/i18n/server";
import type { Translate } from "@/features/i18n/translate";
import {
  angolaTieOptions,
  availabilityOptions,
  labelOf,
  monetizationOptions,
  requestOptions,
  stageOptions,
} from "@/features/projects/options";
import { ProjectCard } from "@/features/projects/project-card";
import { type ProjectCardData } from "@/features/projects/queries";
import {
  exploreHref,
  type ExploreParams,
  filterNames,
  periodOptions,
} from "@/features/projects/search";
import { pickCard, PromotionCard } from "@/features/promotions/display";
import { leadingProjectBadges } from "@/features/ranking/queries";
import { emptyRating } from "@/features/ratings/rules";
import { projectRatings } from "@/features/ratings/store";
import { voteContext } from "@/features/votes/queries";
import { VoteControl } from "@/features/votes/vote-control";
import { categoryName } from "@/lib/categories";
import { provinces } from "@/lib/provinces";

/** How an active filter reads to a person. */
function filterLabel(t: Translate, name: (typeof filterNames)[number], value: string): string {
  switch (name) {
    case "q":
      return `"${value}"`;
    case "categoria":
      return t(categoryName(value) ?? value);
    case "fase":
      return t(labelOf(stageOptions, value) ?? value);
    case "disponibilidade":
      return t(labelOf(availabilityOptions, value) ?? value);
    case "procura":
      return t`Procura: ${t(labelOf(requestOptions, value) ?? value)}`;
    case "modelo":
      return t(labelOf(monetizationOptions, value) ?? value);
    case "ligacao":
      return t(labelOf(angolaTieOptions, value) ?? value);
    case "provincia":
      return provinces.find((province) => province.key === value)?.name ?? value;
    case "pais":
      return value === "ao"
        ? "Angola"
        : (new Intl.DisplayNames("pt-PT", { type: "region" }).of(value.toUpperCase()) ?? value);
    case "periodo":
      return t(labelOf(periodOptions, value) ?? value);
  }
}

/** The filters in use, each with a way to drop it, and one to drop them all. */
export async function ActiveFilters({ params, base }: { params: ExploreParams; base?: string }) {
  const t = await getTranslations();

  const active = filterNames.flatMap((name) => {
    const value = params[name];
    return value ? [{ name, label: filterLabel(t, name, value) }] : [];
  });
  if (active.length === 0) {
    return null;
  }
  return (
    <ul aria-label={t("Filtros em uso")} className="flex flex-wrap items-center gap-2">
      {active.map((filter) => (
        <li key={filter.name}>
          <Link
            href={exploreHref({ ...params, [filter.name]: undefined, pagina: undefined }, base)}
            className="flex items-center gap-1.5 rounded-full border bg-background py-1 pr-2 pl-3 text-sm font-medium outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {filter.label}
            <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" aria-hidden="true" />
            <span className="sr-only">{t("Retirar este filtro")}</span>
          </Link>
        </li>
      ))}
      {active.length > 1 && (
        <li>
          <Link
            href={exploreHref({ ordem: params.ordem }, base)}
            className="rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t("Limpar filtros")}
          </Link>
        </li>
      )}
    </ul>
  );
}

interface ProjectListProps {
  projects: ProjectCardData[];
  /** Given with `pages` and `params` when the list is one page of several. */
  page?: number;
  pages?: number;
  params?: ExploreParams;
  /** The address the pages are under, when it is not /projectos. */
  base?: string;
  anchor?: string;
  layout?: "row" | "tile";
  /** Leaves room for one sponsored card among the projects, when one is on air. */
  promoted?: boolean;
  showAchievements?: boolean;
}

/** Published projects as cards with their votes, and links to the pages before and after. */
export async function ProjectList({
  projects,
  page = 1,
  pages = 1,
  params = {},
  base,
  anchor,
  layout = "row",
  promoted = false,
  showAchievements = false,
}: ProjectListProps) {
  const promotion = promoted ? await pickCard() : undefined;
  // After the third project, or at the end of a shorter list.
  const promotionAfter = Math.min(projects.length, 3) - 1;
  const ids = projects.map((project) => project.id);
  const [{ viewerId, votes, ownProjects }, saved, featured, ratings, achievements] =
    await Promise.all([
      voteContext(ids),
      savedAmong(ids),
      featuredAmong(ids),
      projectRatings(ids),
      showAchievements ? leadingProjectBadges(ids) : undefined,
    ]);
  return (
    <>
      <ul
        className={
          layout === "tile" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-4"
        }
      >
        {projects.map((project, index) => (
          <Fragment key={project.id}>
            <li>
              <ProjectCard
                project={project}
                layout={layout}
                achievement={achievements?.get(project.id)}
                rating={ratings.get(project.id) ?? emptyRating}
                href={project.slug ? `/projectos/${project.slug}` : undefined}
                aside={featured.has(project.id) ? <FeaturedMark /> : undefined}
                vote={
                  <>
                    {project.ownerId !== viewerId && (
                      <FavoriteButton
                        projectId={project.id}
                        projectName={project.name}
                        saved={saved.has(project.id)}
                      />
                    )}
                    <CommentCount slug={project.slug} count={project.commentCount} />
                    <VoteControl
                      projectId={project.id}
                      projectName={project.name}
                      score={project.upvotes}
                      vote={votes.get(project.id) ?? 0}
                      own={ownProjects.has(project.id)}
                    />
                  </>
                }
              />
            </li>
            {promotion && index === promotionAfter && (
              <li className={layout === "tile" ? "[&>article]:h-full" : undefined}>
                <PromotionCard promotion={promotion} compact={layout === "tile"} />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
      <ListPagination
        path={base ?? "/projectos"}
        anchor={anchor}
        params={{ ...params, pagina: undefined }}
        pagination={{ page, pages }}
      />
    </>
  );
}

/** "1 projecto", "12 projectos". */
export function countLabel(total: number, t: Translate): string {
  return total === 1 ? t("1 projecto") : t`${total} projectos`;
}

export async function RecommendationNote({ personal }: { personal: boolean }) {
  const t = await getTranslations();

  return (
    <p className="text-sm text-muted-foreground">
      {personal
        ? t("Sugestões com base nas categorias dos projectos que guardou ou apoiou.")
        : t("Mostramos os mais recentes até ter projectos guardados ou apoiados.")}
    </p>
  );
}
