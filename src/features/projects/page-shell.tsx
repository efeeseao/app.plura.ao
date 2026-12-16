import { type ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** The frame of the project pages: the site header and a column for the content. */
export function ProjectShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

/** Holds the page's place while the session and the project are being read. */
export function ProjectFallback() {
  return <div aria-hidden="true" className="h-96 animate-pulse rounded-2xl bg-muted/60" />;
}
