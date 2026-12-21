import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import { kindLabel } from "@/features/announcements/rules";
import { formatLocale } from "@/features/i18n/locale";
import { publicLocale, translations } from "@/features/i18n/server";
import type { ClosedEntry } from "@/features/ranking/queries";
import { RankBadge } from "@/features/ranking/rank-badge";

/** A closed week as it ended: places, names, and the supports each announcement had at the close. */
export async function ClosedList({ entries }: { entries: ClosedEntry[] }) {
  const locale = await publicLocale();
  const t = translations(locale);

  return (
    <ol className="divide-y overflow-hidden rounded-xl border bg-card">
      {entries.map((entry) => (
        <li key={entry.rank} className="flex items-center gap-2.5 px-3 py-3 sm:gap-4 sm:px-4">
          <div className="flex shrink-0 items-center gap-2">
            <RankBadge rank={entry.rank} locale={locale} />
            <ProjectLogo
              name={entry.name}
              logoUrl={entry.logoUrl}
              className="size-9 rounded-xl text-lg sm:size-11"
            />
          </div>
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
          <p className="min-w-12 shrink-0 rounded-lg bg-muted/60 px-2 py-1 text-center">
            <span className="block font-heading text-lg font-bold tabular-nums">
              {entry.score.toLocaleString(formatLocale(locale))}
            </span>
            <span className="block text-xs text-muted-foreground">
              {t(entry.score === 1 ? "apoio" : "apoios")}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}
