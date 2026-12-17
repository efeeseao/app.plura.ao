import { ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Fragment } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { CommentCount } from "@/features/comments/comment-count";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { savedAmong } from "@/features/favorites/queries";
import { FeaturedMark } from "@/features/featured/mark";
import { featuredAmong } from "@/features/featured/queries";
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
import { voteContext } from "@/features/votes/queries";
import { VoteControl } from "@/features/votes/vote-control";
import { categoryName } from "@/lib/categories";
import { provinces } from "@/lib/provinces";

/** How an active filter reads to a person. */
function filterLabel(name: (typeof filterNames)[number], value: string): string {
  switch (name) {
    case "q":
      return `"${value}"`;
    case "categoria":
      return categoryName(value) ?? value;
    case "fase":
      return labelOf(stageOptions, value) ?? value;
    case "disponibilidade":
      return labelOf(availabilityOptions, value) ?? value;
    case "procura":
      return `Procura: ${labelOf(requestOptions, value) ?? value}`;
    case "modelo":
      return labelOf(monetizationOptions, value) ?? value;
    case "ligacao":
      return labelOf(angolaTieOptions, value) ?? value;
    case "provincia":
      return provinces.find((province) => province.key === value)?.name ?? value;
    case "pais":
      return value === "ao"
        ? "Angola"
        : (new Intl.DisplayNames("pt-PT", { type: "region" }).of(value.toUpperCase()) ?? value);
    case "periodo":
      return labelOf(periodOptions, value) ?? value;
  }
}

/** The filters in use, each with a way to drop it, and one to drop them all. */
export function ActiveFilters({ params, base }: { params: ExploreParams; base?: string }) {
  const active = filterNames.flatMap((name) => {
    const value = params[name];
    return value ? [{ name, label: filterLabel(name, value) }] : [];
  });
  if (active.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Filtros em uso" className="flex flex-wrap items-center gap-2">
      {active.map((filter) => (
        <li key={filter.name}>
          <Link
            href={exploreHref({ ...params, [filter.name]: undefined, pagina: undefined }, base)}
            className="flex items-center gap-1.5 rounded-full border bg-background py-1 pr-2 pl-3 text-sm font-medium outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {filter.label}
            <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Retirar este filtro</span>
          </Link>
        </li>
      ))}
      {active.length > 1 && (
        <li>
          <Link
            href={exploreHref({ ordem: params.ordem }, base)}
            className="rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Limpar filtros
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
  /** Leaves room for one sponsored card among the projects, when one is on air. */
  promoted?: boolean;
}

/** Published projects as cards with their votes, and links to the pages before and after. */
export async function ProjectList({
  projects,
  page = 1,
  pages = 1,
  params = {},
  base,
  promoted = false,
}: ProjectListProps) {
  const promotion = promoted ? await pickCard() : undefined;
  // After the third project, or at the end of a shorter list.
  const promotionAfter = Math.min(projects.length, 3) - 1;
  const ids = projects.map((project) => project.id);
  const [{ viewerId, votes }, saved, featured] = await Promise.all([
    voteContext(ids),
    savedAmong(ids),
    featuredAmong(ids),
  ]);
  return (
    <>
      <ul className="flex flex-col gap-4">
        {projects.map((project, index) => (
          <Fragment key={project.id}>
            <li>
              <ProjectCard
                project={project}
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
                      score={project.score}
                      vote={votes.get(project.id) ?? 0}
                      own={project.ownerId === viewerId}
                    />
                  </>
                }
              />
            </li>
            {promotion && index === promotionAfter && (
              <li>
                <PromotionCard promotion={promotion} />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Button asChild variant="outline">
              <Link href={exploreHref({ ...params, pagina: page - 1 }, base)} rel="prev">
                <HugeiconsIcon icon={ArrowLeft01Icon} />
                Anterior
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <p className="text-sm text-muted-foreground">
            Página {page} de {pages}
          </p>
          {page < pages ? (
            <Button asChild variant="outline">
              <Link href={exploreHref({ ...params, pagina: page + 1 }, base)} rel="next">
                Seguinte
                <HugeiconsIcon icon={ArrowRight01Icon} />
              </Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

/** "1 projecto", "12 projectos". */
export function countLabel(total: number): string {
  return total === 1 ? "1 projecto" : `${total} projectos`;
}
