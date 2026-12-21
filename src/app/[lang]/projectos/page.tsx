import {
  Compass01Icon,
  GridViewIcon,
  MapsLocation01Icon,
  SearchRemoveIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { Loading, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { FeaturedSlot } from "@/features/featured/display";
import { formatLocale } from "@/features/i18n/locale";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ExploreFilters } from "@/features/projects/explore-filters";
import { ProjectShell } from "@/features/projects/page-shell";
import {
  ActiveFilters,
  countLabel,
  ProjectList,
  RecommendationNote,
} from "@/features/projects/project-list";
import { searchProjects } from "@/features/projects/queries";
import {
  exploreHref,
  type ExploreParams,
  filterNames,
  parseExploreParams,
} from "@/features/projects/search";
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

function ResultsFallback() {
  return (
    <Loading className="space-y-4">
      <Skeleton className="h-5 w-32" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-40 rounded-2xl" />
        ))}
      </div>
    </Loading>
  );
}

async function Explore({ searchParams }: Pick<PageProps<"/[lang]/projectos">, "searchParams">) {
  const t = await getTranslations();
  const locale = formatLocale(await publicLocale());
  const params = parseExploreParams(await searchParams);

  return (
    <>
      <ExploreFilters
        key={exploreHref({ ...params, pagina: undefined })}
        params={params}
        countries={countryOptions(locale)}
      />
      <Suspense fallback={null}>
        <FeaturedSlot />
      </Suspense>
      <section
        id="resultados"
        aria-labelledby="resultados-titulo"
        className="scroll-mt-6 space-y-4"
      >
        <h2 id="resultados-titulo" className="font-heading text-xl font-bold tracking-tight">
          {t("Resultados")}
        </h2>
        <Suspense fallback={<ResultsFallback />}>
          <Results params={params} />
        </Suspense>
      </section>
    </>
  );
}

async function Results({ params }: { params: ExploreParams }) {
  const t = await getTranslations();
  const { total, projects, page, pages, recommendation } = await searchProjects(params);
  const filtered = filterNames.some((name) => params[name]);

  return (
    <>
      <div className="-mt-2 space-y-2">
        <p role="status" className="text-sm text-muted-foreground tabular-nums">
          {filtered ? t`${countLabel(total, t)} com estes filtros` : countLabel(total, t)}
        </p>
        {params.ordem === "para-si" && (
          <RecommendationNote personal={recommendation === "personal"} />
        )}
        <ActiveFilters params={params} />
      </div>
      {projects.length > 0 ? (
        <ProjectList
          layout="tile"
          anchor="resultados"
          projects={projects}
          page={page}
          pages={pages}
          params={params}
          promoted
        />
      ) : (
        <div className="rounded-2xl border border-dashed bg-card px-5 py-12 text-center">
          <HugeiconsIcon
            icon={SearchRemoveIcon}
            className="mx-auto mb-3 size-7 text-muted-foreground"
            aria-hidden
          />
          <h3 className="font-heading text-lg font-semibold">
            {filtered ? t("Nenhum projecto corresponde") : t("Ainda não há projectos publicados")}
          </h3>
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
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[lang]/projectos">) {
  const t = await getTranslations();

  return (
    <ProjectShell>
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-lime/35 sm:size-14">
            <HugeiconsIcon icon={Compass01Icon} className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("Explorar projectos")}
            </h1>
            <p className="mt-1 text-pretty text-muted-foreground">
              {t("Produtos digitais feitos em Angola e pela diáspora.")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/projectos/categorias">
              <HugeiconsIcon icon={GridViewIcon} aria-hidden />
              {t("Categorias")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/mapa">
              <HugeiconsIcon icon={MapsLocation01Icon} aria-hidden />
              {t("Mapa")}
            </Link>
          </Button>
        </div>
      </header>
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-32 rounded-2xl" />
            <ResultsFallback />
          </div>
        }
      >
        <Explore searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
