import { type Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { projectCounts } from "@/features/projects/queries";
import { categoryGroups } from "@/lib/categories";

export const metadata: Metadata = {
  title: "Categorias · Plura",
  description: "Os projectos da Plura por categoria, da tecnologia à agricultura.",
  alternates: { canonical: "/projectos/categorias" },
};

async function Groups() {
  const { categories } = await projectCounts();
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {categoryGroups.map((group) => (
        <section key={group.key} className="rounded-2xl border bg-card px-5 py-5 shadow-sm sm:px-6">
          <h2 className="font-heading text-lg font-semibold">{group.name}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {group.categories.map((category) => {
              const count = categories.get(category.key) ?? 0;
              return (
                <li key={category.key}>
                  <Link
                    href={`/projectos/categorias/${category.key}`}
                    className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-sm font-medium outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {category.name}
                    {count > 0 && (
                      <span className="rounded-full bg-lime/60 px-1.5 text-xs font-semibold tabular-nums">
                        {count}
                        <span className="sr-only"> {count === 1 ? "projecto" : "projectos"}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <ProjectShell>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos" className="underline underline-offset-4">
            Explorar
          </Link>
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">Categorias</h1>
      </div>
      <Suspense fallback={<ProjectFallback />}>
        <Groups />
      </Suspense>
    </ProjectShell>
  );
}
