import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { Loading, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { CategoryDirectory } from "@/features/projects/category-directory";
import { ProjectShell } from "@/features/projects/page-shell";
import { projectCounts } from "@/features/projects/queries";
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
  const { categories } = await projectCounts();
  return <CategoryDirectory counts={Object.fromEntries(categories)} />;
}

export default async function Page() {
  const t = await getTranslations();

  return (
    <ProjectShell>
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("Categorias")}
          </h1>
          <p className="mt-2 max-w-prose text-pretty text-muted-foreground">
            {t("Os projectos da Plura por categoria, da tecnologia à agricultura.")}
          </p>
        </div>
        <Button asChild variant="outline" size="lg">
          <Link href="/projectos">
            {t("Ver todos os projectos")}
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
          </Link>
        </Button>
      </header>
      <Suspense
        fallback={
          <Loading className="grid gap-5">
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </Loading>
        }
      >
        <Groups />
      </Suspense>
    </ProjectShell>
  );
}
