import { type Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { FeaturedSlot } from "@/features/featured/display";
import { ExploreFilters } from "@/features/projects/explore-filters";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ActiveFilters, countLabel, ProjectList } from "@/features/projects/project-list";
import { searchProjects } from "@/features/projects/queries";
import { exploreHref, filterNames, parseExploreParams } from "@/features/projects/search";
import { countryOptions } from "@/lib/countries";

export const metadata: Metadata = {
  title: "Explorar projectos · Plura",
  description:
    "Produtos digitais feitos em Angola e pela diáspora. Pesquise por nome, categoria, fase, província ou pelo que cada projecto procura.",
  alternates: { canonical: "/projectos" },
};

async function Results({ searchParams }: Pick<PageProps<"/projectos">, "searchParams">) {
  const params = parseExploreParams(await searchParams);
  const { total, projects, page, pages } = await searchProjects(params);
  const filtered = filterNames.some((name) => params[name]);

  return (
    <Columns
      asideFirst
      asideLabel="Pesquisa e filtros"
      aside={
        // A new form for each search, so its fields always show the filters in the address.
        <ExploreFilters key={exploreHref(params)} params={params} countries={countryOptions()} />
      }
    >
      <div className="flex flex-col gap-3">
        <p role="status" className="font-heading text-lg font-semibold">
          {filtered ? `${countLabel(total)} com estes filtros` : countLabel(total)}
        </p>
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
            {filtered ? "Nenhum projecto corresponde" : "Ainda não há projectos publicados"}
          </p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            {filtered
              ? "Experimente outras palavras ou retire um filtro."
              : "A Plura está a começar. O primeiro projecto pode ser o seu."}
          </p>
          <Button asChild className="mt-5">
            {filtered ? (
              <Link href="/projectos">Ver todos os projectos</Link>
            ) : (
              <Link href="/projectos/meus">Publicar projecto</Link>
            )}
          </Button>
        </div>
      )}
    </Columns>
  );
}

export default function Page({ searchParams }: PageProps<"/projectos">) {
  return (
    <ProjectShell>
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Explorar projectos</h1>
        <p className="mt-1.5 text-muted-foreground">
          Produtos digitais feitos em Angola e pela diáspora.{" "}
          <Link href="/projectos/categorias" className="underline underline-offset-4">
            Ver por categoria
          </Link>{" "}
          ·{" "}
          <Link href="/mapa" className="underline underline-offset-4">
            Ver no mapa
          </Link>
        </p>
      </div>
      <Suspense fallback={<ProjectFallback />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
