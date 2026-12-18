import { type ReactNode } from "react";

import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import { getTranslations } from "@/features/i18n/server";
import { StageBadge } from "@/features/projects/badges";
import { RatingSummaryText } from "@/features/ratings/rating-summary";
import type { RatingSummary } from "@/features/ratings/rules";
import { categoryName } from "@/lib/categories";

interface ProjectCardProps {
  project: {
    name: string;
    tagline: string;
    logoUrl: string | null;
    mainCategory: string | null;
    stage: string | null;
  };
  /** Where the name leads. Without it the card is not a link. */
  href?: string;
  /** Shown beside the name: a status, for the owner. */
  aside?: ReactNode;
  /** The vote arrows, at the far side of the card. */
  vote?: ReactNode;
  rating?: RatingSummary;
  children?: ReactNode;
}

/** A project in a list: its logo, name, one-line description, category and stage. */
export async function ProjectCard({
  project,
  href,
  aside,
  vote,
  rating,
  children,
}: ProjectCardProps) {
  const t = await getTranslations();
  const name = project.name || t("Projecto sem nome");
  const category = project.mainCategory ? categoryName(project.mainCategory) : undefined;

  return (
    <article className="flex gap-4 rounded-2xl border bg-card p-4 sm:p-5">
      <ProjectLogo name={name} logoUrl={project.logoUrl} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="font-heading text-lg font-bold tracking-tight break-words">
            {href ? (
              <Link
                href={href}
                className="rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
          {aside}
        </div>
        {project.tagline && (
          <p className="mt-0.5 text-pretty break-words text-muted-foreground">{project.tagline}</p>
        )}
        {(category ?? project.stage) && (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <StageBadge stage={project.stage} size="sm" className="text-foreground" />
            {category && t(category)}
          </p>
        )}
        {rating && <RatingSummaryText {...rating} compact />}
        {children}
      </div>
      {vote}
    </article>
  );
}
