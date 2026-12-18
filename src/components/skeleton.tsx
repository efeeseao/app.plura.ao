"use client";

import type { ReactNode } from "react";

import { useTranslations } from "@/features/i18n/use-translations";
import { cn } from "@/lib/utils";

/** A grey shape standing in for something that is still loading. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)}
    />
  );
}

/** Says once, to screen readers, that this part of the page is loading. */
export function Loading({ children, className }: { children: ReactNode; className?: string }) {
  const t = useTranslations();

  return (
    <div role="status" aria-busy="true" data-loading className={className}>
      <span className="sr-only">{t("A carregar")}</span>
      {children}
    </div>
  );
}

/** The top of a page: where it is, its title and a line about it. */
export function HeadingSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="h-4 w-full max-w-lg" />
    </div>
  );
}

/** A list of projects: a logo, two lines of text and the buttons at the side. */
export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-6">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4">
          <Skeleton className="size-13 shrink-0 rounded-xl" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-4 w-full max-w-md" />
          </div>
          <Skeleton className="hidden h-12 w-24 rounded-xl sm:block" />
        </div>
      ))}
    </div>
  );
}

/** A form: labels over fields, and a button. */
export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="flex flex-col gap-5">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="h-11 w-36 rounded-lg" />
    </div>
  );
}

/** A stack of panels, as in the administration. */
export function PanelsSkeleton({ panels = 3 }: { panels?: number }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: panels }, (_, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
          <Skeleton className="h-5 w-56 max-w-full" />
          <Skeleton className="h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-2/3 max-w-md" />
        </div>
      ))}
    </div>
  );
}
