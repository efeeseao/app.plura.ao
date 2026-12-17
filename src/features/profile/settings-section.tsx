import { type ReactNode } from "react";

import { FormSkeleton, Loading } from "@/components/skeleton";
import { cn } from "@/lib/utils";

interface SettingsSectionProps {
  title: string;
  lead?: string;
  /** For the section that deletes things. */
  danger?: boolean;
  children: ReactNode;
}

/** One card of the settings: a title, what it is for, and its form. */
export function SettingsSection({ title, lead, danger, children }: SettingsSectionProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7",
        danger && "border-destructive/40",
      )}
    >
      <h2 className="font-heading text-xl font-bold tracking-tight">{title}</h2>
      {lead && <p className="mt-1 text-sm leading-6 text-pretty text-muted-foreground">{lead}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Holds a section's place while the session is being read. */
export function SettingsFallback() {
  return (
    <Loading className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
      <FormSkeleton />
    </Loading>
  );
}
