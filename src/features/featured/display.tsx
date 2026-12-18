import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Link } from "@/components/link";
import { runningFeatured, runningFeatureOf } from "@/features/featured/queries";
import { FEATURED_LABEL } from "@/features/featured/rules";
import { formatLocale } from "@/features/i18n/locale";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ProjectCard } from "@/features/projects/project-card";
import { ProjectRow } from "@/features/projects/project-row";
import { emptyRating } from "@/features/ratings/rules";
import { projectRatings } from "@/features/ratings/store";

/** The words that mark a featured space as paid. */
async function FeaturedTag() {
  const t = await getTranslations();
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-coral px-2 py-0.5 align-middle text-[0.6875rem] font-bold tracking-wide whitespace-nowrap text-navy uppercase">
      <HugeiconsIcon icon={StarIcon} className="size-3" strokeWidth={2.5} aria-hidden="true" />
      {t(FEATURED_LABEL)}
    </span>
  );
}

/** The featured projects on the home page: apart from the ranking, and labelled. */
export async function FeaturedSection({
  items,
}: {
  /** Already read by the page, so the section arrives with the lists around it and moves nothing. */
  items?: Awaited<ReturnType<typeof runningFeatured>>;
}) {
  const t = await getTranslations();

  const featured = items ?? (await runningFeatured({ take: 3 }));
  if (featured.length === 0) {
    return null;
  }
  const ratings = await projectRatings(featured.map(({ project }) => project.id));
  return (
    <section data-featured="home" className="rounded-2xl border border-dashed px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-heading text-lg font-bold tracking-tight">
          <FeaturedTag />
        </h2>
        <Link
          href="/patrocinadores#destaque"
          className="text-sm text-muted-foreground underline underline-offset-4"
        >
          {t("O que é um destaque")}
        </Link>
      </div>
      <ul className="mt-1 flex flex-col">
        {featured.map((item) => (
          <li key={item.id} data-promo-id={item.id}>
            <ProjectRow project={item.project} rating={ratings.get(item.project.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One featured project above a list. It does not take a place in the list below it. */
export async function FeaturedSlot({ category }: { category?: string }) {
  const t = await getTranslations();

  const [item] = await runningFeatured({ category, take: 1 });
  if (!item) {
    return null;
  }
  const ratings = await projectRatings([item.project.id]);
  return (
    <aside aria-label={t("Projecto em destaque, patrocinado")} data-featured="list">
      <div data-promo-id={item.id}>
        <ProjectCard
          project={item.project}
          rating={ratings.get(item.project.id) ?? emptyRating}
          href={item.project.slug ? `/projectos/${item.project.slug}` : undefined}
          aside={<FeaturedTag />}
        />
      </div>
    </aside>
  );
}

/** On the project's own page: says that it is in the featured spaces, and that this is paid. */
export async function FeaturedNote({ projectId }: { projectId: string }) {
  const locale = await publicLocale();
  const t = translations(locale);
  const feature = await runningFeatureOf(projectId);
  if (!feature?.endsAt) {
    return null;
  }
  const lastDay = new Intl.DateTimeFormat(formatLocale(locale), {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Luanda",
  }).format(new Date(feature.endsAt.getTime() - 1));

  return (
    <section data-featured="note" className="rounded-xl border border-dashed px-4 py-3 text-sm">
      <p>
        <FeaturedTag />
      </p>
      <p className="mt-1 text-pretty text-muted-foreground">
        {t`Este projecto paga para aparecer nos espaços de destaque da Plura até ${lastDay}. O destaque não conta para o ranking.`}{" "}
        <Link href="/patrocinadores#destaque" className="underline underline-offset-4">
          {t("O que é um destaque")}
        </Link>
      </p>
    </section>
  );
}
