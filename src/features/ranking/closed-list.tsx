import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import { kindLabel } from "@/features/announcements/rules";
import { publicLocale, translations } from "@/features/i18n/server";
import type { ClosedEntry } from "@/features/ranking/queries";
import { placeLabel } from "@/features/ranking/rules";
import { cn } from "@/lib/utils";

const medals: Record<number, string> = {
  1: "bg-amber-400/30",
  2: "bg-slate-400/25",
  3: "bg-orange-400/25",
};

/** A closed week as it ended: places, names, and the supports each announcement had at the close. */
export async function ClosedList({ entries }: { entries: ClosedEntry[] }) {
  const locale = await publicLocale();
  const t = translations(locale);

  return (
    <ol className="divide-y overflow-hidden rounded-xl border bg-card">
      {entries.map((entry) => (
        <li key={entry.rank} className="flex items-center gap-3 px-4 py-3 sm:gap-4">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums",
              medals[entry.rank] ?? "bg-muted",
            )}
          >
            <span className="sr-only">{t("Lugar ")}</span>
            {placeLabel(entry.rank, locale)}
          </span>
          <ProjectLogo name={entry.name} logoUrl={entry.logoUrl} className="size-11 text-xl" />
          <div className="min-w-0 flex-1">
            <h3 className="font-heading font-semibold break-words">
              {entry.href ? (
                <Link
                  href={entry.href}
                  className="rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {entry.name}
                </Link>
              ) : (
                entry.name
              )}
            </h3>
            {entry.title ? (
              <p className="line-clamp-1 text-sm text-muted-foreground">
                {t(kindLabel(entry.kind))}: {entry.title}
              </p>
            ) : (
              entry.tagline && (
                <p className="line-clamp-1 text-sm text-muted-foreground">{entry.tagline}</p>
              )
            )}
            {!entry.href && (
              <p className="text-sm text-muted-foreground">
                {t("Este projecto já não está público.")}
              </p>
            )}
          </div>
          <p className="shrink-0 text-right">
            <span className="block font-heading text-lg font-bold tabular-nums">{entry.score}</span>
            <span className="block text-xs text-muted-foreground">
              {t(entry.score === 1 ? "apoio" : "apoios")}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}
