import type { Metadata } from "next";
import { Suspense } from "react";

import { SiteHeader } from "@/components/site-header";
import { formatLocale } from "@/features/i18n/locale";
import { publicLocale, translations } from "@/features/i18n/server";
import { MapExplorer } from "@/features/map/map-explorer";
import { listMapProjects } from "@/features/projects/queries";
import { countryOptions } from "@/lib/countries";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Mapa dos projectos"),
    description: t(
      "Onde nascem os projectos digitais angolanos: província a província em Angola, e na diáspora pelo mundo.",
    ),
    path: "/mapa",
  });
}

async function Explorer() {
  const locale = formatLocale(await publicLocale());
  const projects = await listMapProjects();
  const countries = [{ code: "ao", name: "Angola" }, ...countryOptions(locale)].sort((a, b) =>
    a.name.localeCompare(b.name, locale),
  );
  return <MapExplorer projects={projects} countries={countries} />;
}

export default function Page() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main>
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-[calc(100dvh-4rem-1px)] animate-pulse bg-muted/60"
            />
          }
        >
          <Explorer />
        </Suspense>
      </main>
    </div>
  );
}
