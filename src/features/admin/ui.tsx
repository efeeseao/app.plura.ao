import { ArrowDown01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, type ReactNode } from "react";

import { Loading, PanelsSkeleton, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/features/projects/badges";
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
      <h1 className="font-heading text-2xl font-bold text-balance sm:text-3xl">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{children}</p>}
    </header>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-xl border bg-card p-5", className)}>{children}</div>;
}

export function AdminCardGrid({ className, ...props }: ComponentProps<"ul">) {
  return (
    <div className={cn("@container", className)}>
      <ul
        className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3 @4xl:grid-cols-4 [&>li]:min-w-0"
        {...props}
      />
    </div>
  );
}

export function AdminCardGridFallback() {
  return (
    <Loading>
      <AdminCardGrid aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index}>
            <Panel className="space-y-3 p-4">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </Panel>
          </li>
        ))}
      </AdminCardGrid>
    </Loading>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed px-5 py-8 text-center text-muted-foreground">
      {children}
    </p>
  );
}

const tagTones = { plain: "neutral", good: "green", bad: "red", warn: "amber" } as const;

/** A short mark on a row: a state or a count, in the same badges as the rest of the site. */
export function Tag({
  tone = "plain",
  children,
}: {
  tone?: keyof typeof tagTones;
  children: ReactNode;
}) {
  return (
    <Badge tone={tagTones[tone]} size="sm" plain={tone === "plain"}>
      {children}
    </Badge>
  );
}

export function AdminFallback() {
  return (
    <Loading>
      <PanelsSkeleton />
    </Loading>
  );
}

/**
 * A decision that needs more than a click, folded away until it is opened.
 * Closed it sits in the row of buttons; open it takes the whole width.
 */
export function Fold({
  summary,
  danger = false,
  children,
}: {
  summary: string;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="group open:basis-full">
      <summary
        className={cn(
          "inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden",
          danger && "border-coral/50 text-[#a8321c] dark:text-coral",
        )}
      >
        {summary}
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          aria-hidden="true"
          className="size-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="mt-2 rounded-lg bg-muted/60 p-4">{children}</div>
    </details>
  );
}

/** The row of decisions at the foot of a panel. */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-4 flex flex-wrap items-start gap-2 border-t pt-4">{children}</div>;
}

/** Finds a row by a word. The page reads it from the address, so a search can be shared. */
export function SearchForm({
  defaultValue,
  label,
  placeholder,
}: {
  defaultValue: string;
  label: string;
  placeholder: string;
}) {
  return (
    <form className="mb-5 flex max-w-lg gap-2" role="search">
      <div className="relative flex-1">
        <HugeiconsIcon
          icon={Search01Icon}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          name="q"
          defaultValue={defaultValue}
          aria-label={label}
          placeholder={placeholder}
          className="h-9 bg-card pl-9"
        />
      </div>
      <Button type="submit" size="lg" variant="outline">
        Procurar
      </Button>
    </form>
  );
}
