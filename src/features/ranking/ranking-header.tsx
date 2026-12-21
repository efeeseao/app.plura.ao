import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function RankingHeader({
  title,
  period,
  status,
  live = false,
  children,
}: {
  title: string;
  period: string;
  status: string;
  live?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
      <div className="min-w-0">
        <p
          className={cn(
            "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
            live ? "bg-lime/45 text-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {status}
        </p>
        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">{period}</p>
      </div>
      {children}
    </header>
  );
}
