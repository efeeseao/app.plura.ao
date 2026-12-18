import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { FeaturedSlot } from "@/features/featured/display";
import { formatLocale } from "@/features/i18n/locale";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ExploreFilters } from "@/features/projects/explore-filters";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import {
  ActiveFilters,
  countLabel,
  ProjectList,
  RecommendationNote,
} from "@/features/projects/project-list";
import { searchProjects } from "@/features/projects/queries";
import { exploreHref, filterNames, parseExploreParams } from "@/features/projects/search";
import { countryOptions } from "@/lib/countries";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Explorar projectos"),
    description: t(
      "Produtos digitais feitos em Angola e pela diáspora. Pesquise por nome, categoria, fase, província ou pelo que cada projecto procura.",
    ),
    path: "/projectos",
  });
}

async function Results({ searchParams }: Pick<PageProps<"/[lang]/projectos">, "searchParams">) {
  const t = await getTranslations();

  const locale = formatLocale(await publicLocale());
  const params = parseExploreParams(await searchParams);
  const { total, projects, page, pages, recommendation } = await searchProjects(params);
  const filtered = filterNames.some((name) => params[name]);

  return (
    <Columns
      asideFirst
      asideLabel={t("Pesquisa e filtros")}
      aside={
        // A new form for each search, so its fields always show the filters in the address.
        <ExploreFilters
          key={exploreHref(params)}
          params={params}
          countries={countryOptions(locale)}
        />
      }
    >
      <div className="flex flex-col gap-3">
        <p role="status" className="font-heading text-lg font-semibold">
          {filtered ? t`${countLabel(total, t)} com estes filtros` : countLabel(total, t)}
        </p>
        {params.ordem === "para-si" && (
          <RecommendationNote personal={recommendation === "personal"} />
        )}
        <ActiveFilters params={params} />
      </div>
      <Suspense fallback={null}>
        <FeaturedSlot />
      </Suspense>
      {projects.length > 0 ? (
        <ProjectList projects={projects} page={page} pages={pages} params={params} promoted />
      ) : (
        <div className="rounded-2xl border border-dashed px-5 py-12 text-center">
          <p className="font-heading text-lg font-semibold">
            {filtered ? t("Nenhum projecto corresponde") : t("Ainda não há projectos publicados")}
          </p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            {filtered
              ? t("Experimente outras palavras ou retire um filtro.")
              : t("A Plura está a começar. O primeiro projecto pode ser o seu.")}
          </p>
          <Button asChild className="mt-5">
            {filtered ? (
              <Link href={exploreHref({ ordem: params.ordem })}>{t("Ver todos os projectos")}</Link>
            ) : (
              <Link href="/projectos/meus">{t("Publicar projecto")}</Link>
            )}
          </Button>
        </div>
      )}
    </Columns>
  );
}

export default async function Page({ searchParams }: PageProps<"/[lang]/projectos">) {
  const t = await getTranslations();

  return (
    <ProjectShell>
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          {t("Explorar projectos")}
        </h1>
        <p className="mt-1.5 text-muted-foreground">
          {t("Produtos digitais feitos em Angola e pela diáspora.")}
        </p>
      </div>
      <Suspense fallback={<ProjectFallback />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
