import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

const dateTime = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Luanda",
});

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}

export function AdminHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
      {children && <p className="mt-1 max-w-2xl text-muted-foreground">{children}</p>}
    </header>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-xl border bg-card p-5", className)}>{children}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed px-5 py-8 text-center text-muted-foreground">
      {children}
    </p>
  );
}

export function Tag({
  tone = "plain",
  children,
}: {
  tone?: "plain" | "good" | "bad";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-xs font-medium",
        tone === "good" && "border-transparent bg-lime text-navy",
        tone === "bad" && "border-coral/60 bg-coral/15",
      )}
    >
      {children}
    </span>
  );
}

export function AdminFallback() {
  return <div aria-hidden="true" className="h-64 animate-pulse rounded-xl bg-muted" />;
}

/** A group of decisions folded away until the team member opens it. */
export function Fold({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="group rounded-md border">
      <summary className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
        {summary}
      </summary>
      <div className="border-t p-3">{children}</div>
    </details>
  );
}
