import { type ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HeadingSkeleton, Loading, RowsSkeleton } from "@/components/skeleton";
import { cn } from "@/lib/utils";

interface ProjectShellProps {
  children: ReactNode;
  /** A single centred column, for forms and the owner's own pages. */
  narrow?: boolean;
}

/**
 * The frame of the project pages: the site header and the content under it,
 * as wide as the header so the page starts where the logo does.
 */
export function ProjectShell({ children, narrow = false }: ProjectShellProps) {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main
        className={cn(
          "mx-auto flex flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10",
          // A full page reserves a screen of height, so the footer does not jump when the content arrives.
          narrow ? "max-w-3xl" : "min-h-dvh max-w-6xl",
        )}
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

interface ColumnsProps {
  children: ReactNode;
  aside: ReactNode;
  asideLabel: string;
  /** On a narrow screen, show the side column before the content instead of after. */
  asideFirst?: boolean;
}

/** The content with a side column, as on the home page. One column on a narrow screen. */
export function Columns({ children, aside, asideLabel, asideFirst = false }: ColumnsProps) {
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className={cn("flex min-w-0 flex-col gap-6", asideFirst && "order-last lg:order-none")}>
        {children}
      </div>
      <aside aria-label={asideLabel} className="flex flex-col gap-6">
        {aside}
      </aside>
    </div>
  );
}

/** Holds the page's place while the session and the project are being read. */
/** A page on its way: its heading and a list under it. */
export function ProjectFallback() {
  return (
    <Loading className="flex flex-col gap-8">
      <HeadingSkeleton />
      <RowsSkeleton />
    </Loading>
  );
}
