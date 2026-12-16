import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { countLabel, ProjectList } from "@/features/projects/project-list";
import { searchProjects } from "@/features/projects/queries";
import { parseExploreParams } from "@/features/projects/search";
import { categoryGroups, categoryName } from "@/lib/categories";

type Props = PageProps<"/projectos/categorias/[categoria]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria } = await params;
  const name = categoryName(categoria);
  if (!name) {
    return { title: "Categoria · Plura", robots: { index: false, follow: false } };
  }
  return {
    title: `${name} · Plura`,
    description: `Projectos de ${name} feitos em Angola e pela diáspora.`,
    alternates: { canonical: `/projectos/categorias/${categoria}` },
  };
}

async function Category({ params, searchParams }: Props) {
  const { categoria } = await params;
  const name = categoryName(categoria);
  if (!name) {
    notFound();
  }
  const group = categoryGroups.find((item) =>
    item.categories.some((category) => category.key === categoria),
  );
  // Only the page number is read from the address here: the category is the filter.
  const { pagina } = parseExploreParams(await searchParams);
  const base = `/projectos/categorias/${categoria}`;
  const { total, projects, page, pages } = await searchProjects({ categoria, pagina });

  return (
    <>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos/categorias" className="underline underline-offset-4">
            Categorias
          </Link>
          {group && ` · ${group.name}`}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">{name}</h1>
        <p role="status" className="mt-1.5 text-muted-foreground">
          {countLabel(total)}
        </p>
      </div>
      {projects.length > 0 ? (
        <ProjectList
          projects={projects}
          page={page}
          pages={pages}
          params={{ pagina }}
          base={base}
        />
      ) : (
        <div className="rounded-2xl border border-dashed px-5 py-12 text-center">
          <p className="font-heading text-lg font-semibold">
            Ainda não há projectos nesta categoria
          </p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            Se o seu projecto é de {name}, pode ser o primeiro.
          </p>
          <Button asChild className="mt-5">
            <Link href="/projectos/meus">Publicar projecto</Link>
          </Button>
        </div>
      )}
      {group && group.categories.length > 1 && (
        <section>
          <h2 className="font-heading text-lg font-semibold">Mais em {group.name}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {group.categories
              .filter((category) => category.key !== categoria)
              .map((category) => (
                <li key={category.key}>
                  <Link
                    href={`/projectos/categorias/${category.key}`}
                    className="block rounded-full border bg-background px-3 py-1.5 text-sm font-medium outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Page(props: Props) {
  return (
    <ProjectShell>
      <Suspense fallback={<ProjectFallback />}>
        <Category {...props} />
      </Suspense>
    </ProjectShell>
  );
}
