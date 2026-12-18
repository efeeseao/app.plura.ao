import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { projectCounts } from "@/features/projects/queries";
import { categoryGroups } from "@/lib/categories";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Categorias"),
    description: t("Os projectos da Plura por categoria, da tecnologia à agricultura."),
    path: "/projectos/categorias",
  });
}

async function Groups() {
  const t = await getTranslations();

  const { categories } = await projectCounts();
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {categoryGroups.map((group) => (
        <section key={group.key} className="rounded-2xl border bg-card px-5 py-5 sm:px-6">
          <h2 className="font-heading text-lg font-semibold">{t(group.name)}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {group.categories.map((category) => {
              const count = categories.get(category.key) ?? 0;
              return (
                <li key={category.key}>
                  <Link
                    href={`/projectos/categorias/${category.key}`}
                    className="flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-sm font-medium outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {t(category.name)}
                    {count > 0 && (
                      <span className="rounded-full bg-lime/60 px-1.5 text-xs font-semibold tabular-nums">
                        {count}
                        <span className="sr-only">
                          {" "}
                          {count === 1 ? t("projecto") : t("projectos")}
                        </span>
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

export default async function Page() {
  const t = await getTranslations();

  return (
    <ProjectShell>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos" className="underline underline-offset-4">
            {t("Explorar")}
          </Link>
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">
          {t("Categorias")}
        </h1>
      </div>
      <Suspense fallback={<ProjectFallback />}>
        <Groups />
      </Suspense>
    </ProjectShell>
  );
}
