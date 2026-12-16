import { type Metadata } from "next";
import { Suspense } from "react";

import { SiteHeader } from "@/components/site-header";
import { MapExplorer } from "@/features/map/map-explorer";
import { listMapProjects } from "@/features/projects/queries";
import { countryOptions } from "@/lib/countries";

export const metadata: Metadata = {
  title: "Mapa dos projectos · Plura",
  description:
    "Onde nascem os projectos digitais angolanos: província a província em Angola, e na diáspora pelo mundo.",
  alternates: { canonical: "/mapa" },
};

async function Explorer() {
  const projects = await listMapProjects();
  const countries = [{ code: "ao", name: "Angola" }, ...countryOptions()].sort((a, b) =>
    a.name.localeCompare(b.name, "pt-PT"),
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
