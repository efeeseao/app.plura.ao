import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface StatusPageProps {
  /** The number people know the situation by, such as 404. Decorative: the title says it in words. */
  code?: string;
  title: string;
  /** What happened and what the person can do, in a sentence or two. */
  children: ReactNode;
  /** The ways out: buttons and links. */
  actions?: ReactNode;
  className?: string;
}

/**
 * One look for every page that says "this is not what you came for": not
 * found, not allowed, broken, closed for maintenance.
 */
export function StatusPage({ code, title, children, actions, className }: StatusPageProps) {
  return (
    <div
      data-status-page={code ?? ""}
      className={cn(
        "mx-auto flex w-full max-w-xl flex-col items-center py-10 text-center",
        className,
      )}
    >
      {code && (
        <p
          aria-hidden="true"
          className="font-heading text-7xl leading-none font-extrabold tracking-tighter text-foreground/15 tabular-nums sm:text-8xl"
        >
          {code}
        </p>
      )}
      <h1 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
        {title}
      </h1>
      <div className="mt-2 text-pretty text-muted-foreground">{children}</div>
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
