import { type ReactNode } from "react";

import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import { FeaturedMark } from "@/features/featured/mark";
import { getTranslations } from "@/features/i18n/server";
import { StageBadge } from "@/features/projects/badges";
import { labelOf, stageOptions } from "@/features/projects/options";
import { type ProjectRowData } from "@/features/projects/queries";
import { RatingSummaryText } from "@/features/ratings/rating-summary";
import { emptyRating, type RatingSummary } from "@/features/ratings/rules";
import { categoryName } from "@/lib/categories";
import { provinces } from "@/lib/provinces";

/** "Huambo", or the country for a project based outside Angola. */
function baseOf(project: ProjectRowData): string | undefined {
  if (!project.baseCountry) {
    return undefined;
  }
  if (project.baseCountry === "ao") {
    return provinces.find((province) => province.key === project.baseProvince)?.name ?? "Angola";
  }
  return new Intl.DisplayNames("pt-PT", { type: "region" }).of(project.baseCountry.toUpperCase());
}

/**
 * A project as one line of a list: logo, name, what it is, its categories,
 * and to the side where it is and how far along. The whole line leads to the
 * project; the categories lead to their own pages.
 */
export async function ProjectRow({
  project,
  rank,
  vote,
  rating = emptyRating,
  featured = false,
}: {
  project: ProjectRowData;
  /** In the featured spaces right now: the name carries a mark saying so. */
  featured?: boolean;
  /** The place in a ranking, when the list is one. */
  rank?: number;
  vote?: ReactNode;
  rating?: RatingSummary;
}) {
  const t = await getTranslations();

  const categories = [project.mainCategory, ...project.secondaryCategories].flatMap((key) => {
    const name = key ? categoryName(key) : undefined;
    return key && name ? [{ key, name }] : [];
  });
  const stage = labelOf(stageOptions, project.stage);
  const base = baseOf(project);

  return (
    <article className="relative -mx-3 flex items-center gap-4 rounded-2xl px-3 py-3.5 transition-colors focus-within:bg-card hover:bg-card">
      <ProjectLogo name={project.name} logoUrl={project.logoUrl} className="size-13 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h3 className="font-heading text-base font-bold tracking-tight wrap-break-word">
          <Link
            href={`/projectos/${project.slug ?? ""}`}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {rank !== undefined && <span className="tabular-nums">{rank}. </span>}
            {project.name}
          </Link>
          {featured && (
            <>
              {" "}
              <FeaturedMark />
            </>
          )}
        </h3>
        {project.tagline && (
          <p className="text-pretty wrap-break-word text-muted-foreground">{project.tagline}</p>
        )}
        {categories.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-x-1.5 text-sm text-muted-foreground">
            {categories.map((category, index) => (
              <li key={category.key} className="flex gap-x-1.5">
                {index > 0 && <span aria-hidden="true">·</span>}
                <Link
                  href={`/projectos/categorias/${category.key}`}
                  className="relative z-10 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {t(category.name)}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <RatingSummaryText {...rating} compact />
      </div>
      {(stage ?? base) && (
        <dl className="hidden shrink-0 flex-col items-end gap-1 text-sm sm:flex">
          {stage && (
            <div>
              <dt className="sr-only">{t("Fase")}</dt>
              <dd>
                <StageBadge stage={project.stage} size="sm" />
              </dd>
            </div>
          )}
          {base && (
            <div>
              <dt className="sr-only">{t("Base")}</dt>
              <dd className="text-muted-foreground">{base}</dd>
            </div>
          )}
        </dl>
      )}
      {vote}
    </article>
  );
}
