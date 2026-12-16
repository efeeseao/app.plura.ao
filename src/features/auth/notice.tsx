import { type ReactNode } from "react";

/** What replaces a form once it has done its job. Announced when it appears. */
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className="rounded-xl border bg-background px-4 py-5">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 text-sm leading-6 text-pretty text-muted-foreground">{children}</p>
    </div>
  );
}
