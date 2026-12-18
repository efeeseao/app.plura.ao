import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { JsonLd } from "@/components/json-ld";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { FeaturedSlot } from "@/features/featured/display";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { countLabel, ProjectList, RecommendationNote } from "@/features/projects/project-list";
import { searchProjects } from "@/features/projects/queries";
import { exploreHref, parseExploreParams } from "@/features/projects/search";
import { CategorySponsors } from "@/features/promotions/display";
import { categoryGroups, categoryName } from "@/lib/categories";
import { hiddenFromSearch, pageMeta } from "@/lib/seo";
import { breadcrumbs } from "@/lib/structured-data";

type Props = PageProps<"/[lang]/projectos/categorias/[categoria]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);

  const { categoria } = await params;
  const category = categoryName(categoria);
  const name = category ? t(category) : undefined;
  if (!name) {
    return { title: t("Categoria · Plura"), ...hiddenFromSearch };
  }
  return pageMeta({
    locale,
    title: t`Projectos de ${name}`,
    description: t`Projectos de ${name} feitos em Angola e pela diáspora angolana, com os votos da comunidade.`,
    path: `/projectos/categorias/${categoria}`,
  });
}

/** The way from the home page to this category, for search engines. */
async function CategoryData({ params }: Pick<Props, "params">) {
  const t = await getTranslations();
  const { categoria } = await params;
  const category = categoryName(categoria);
  const name = category ? t(category) : undefined;
  if (!name) {
    return null;
  }
  return (
    <JsonLd
      data={breadcrumbs([
        { name: t("Categorias"), path: "/projectos/categorias" },
        { name, path: `/projectos/categorias/${categoria}` },
      ])}
    />
  );
}

async function Category({ params, searchParams }: Props) {
  const t = await getTranslations();

  const { categoria } = await params;
  const category = categoryName(categoria);
  const name = category ? t(category) : undefined;
  if (!name) {
    notFound();
  }
  const group = categoryGroups.find((item) =>
    item.categories.some((category) => category.key === categoria),
  );
  // Only the page and the order are read from the address here: the category is the filter.
  const { pagina, ordem } = parseExploreParams(await searchParams);
  const base = `/projectos/categorias/${categoria}`;
  const { total, projects, page, pages, recommendation } = await searchProjects({
    categoria,
    pagina,
    ordem,
  });

  const others = group?.categories.filter((category) => category.key !== categoria) ?? [];

  return (
    <Columns
      asideLabel={t("Outras categorias")}
      aside={
        <>
          {group && others.length > 0 && (
            <section>
              <h2 className="font-heading text-lg font-bold tracking-tight">
                {t("Mais em ")}
                {t(group.name)}
              </h2>
              <ul className="-mx-2 mt-2">
                {others.map((category) => (
                  <li key={category.key}>
                    <Link
                      href={`/projectos/categorias/${category.key}`}
                      className="block rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {t(category.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="text-sm">
            <Link href="/projectos/categorias" className="font-medium underline underline-offset-4">
              {t("Todas as categorias")}
            </Link>
          </p>
        </>
      }
    >
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos/categorias" className="underline underline-offset-4">
            {t("Categorias")}
          </Link>
          {group && ` · ${t(group.name)}`}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">{name}</h1>
        <CategorySponsors category={categoria} />
        <p role="status" className="mt-1.5 text-muted-foreground">
          {countLabel(total, t)}
        </p>
        {total > 1 && (
          <p className="mt-3 flex gap-2 text-sm font-medium">
            {[
              { label: t("Mais recentes"), value: undefined },
              { label: t("Para si"), value: "para-si" },
              { label: t("Mais apoiados"), value: "apoiados" },
            ].map((order) => (
              <Link
                key={order.label}
                href={exploreHref({ ordem: order.value }, base)}
                aria-current={ordem === order.value ? "true" : undefined}
                className="rounded-full border px-3 py-1 outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:border-primary aria-[current]:bg-primary aria-[current]:text-primary-foreground"
              >
                {order.label}
              </Link>
            ))}
          </p>
        )}
        {ordem === "para-si" && <RecommendationNote personal={recommendation === "personal"} />}
      </div>
      <Suspense fallback={null}>
        <FeaturedSlot category={categoria} />
      </Suspense>
      {projects.length > 0 ? (
        <ProjectList
          projects={projects}
          page={page}
          pages={pages}
          params={{ pagina, ordem }}
          base={base}
          promoted
        />
      ) : (
        <div className="rounded-2xl border border-dashed px-5 py-12 text-center">
          <p className="font-heading text-lg font-semibold">
            {t("Ainda não há projectos nesta categoria")}
          </p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            {t("Se o seu projecto é de ")}
            {name}
            {t(", pode ser o primeiro.")}
          </p>
          <Button asChild className="mt-5">
            <Link href="/projectos/meus">{t("Publicar projecto")}</Link>
          </Button>
        </div>
      )}
    </Columns>
  );
}

export default function Page(props: Props) {
  return (
    <ProjectShell>
      <Suspense fallback={null}>
        <CategoryData params={props.params} />
      </Suspense>
      <Suspense fallback={<ProjectFallback />}>
        <Category {...props} />
      </Suspense>
    </ProjectShell>
  );
}
