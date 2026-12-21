import { ArrowUp01Icon, ChampionIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import { KindBadge } from "@/features/announcements/announcement-row";
import { formatLocale, type Locale } from "@/features/i18n/locale";
import { translations } from "@/features/i18n/server";
import type { ClosedEntry } from "@/features/ranking/queries";
import { RankBadge } from "@/features/ranking/rank-badge";
import { cn } from "@/lib/utils";

export function ClosedPodium({ entries, locale }: { entries: ClosedEntry[]; locale: Locale }) {
  const t = translations(locale);

  return (
    <section aria-labelledby="podio-titulo">
      <h2 id="podio-titulo" className="mb-3 flex items-center gap-2 font-heading text-xl font-bold">
        <HugeiconsIcon icon={ChampionIcon} className="size-5" aria-hidden />
        {t("Pódio da semana")}
      </h2>
      <ol start={entries[0]?.rank} className="grid gap-3 md:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.rank} className="min-w-0">
            <article
              className={cn(
                "flex h-full flex-col rounded-2xl border bg-card p-4 sm:p-5",
                entry.rank === 1 && "border-amber-500/40 bg-amber-400/10",
              )}
            >
              <div className="flex items-center gap-3">
                <ProjectLogo
                  name={entry.name}
                  logoUrl={entry.logoUrl}
                  className="size-11 rounded-xl text-lg"
                />
                <h3 className="min-w-0 flex-1 font-heading text-lg font-bold tracking-tight wrap-break-word">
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
                <RankBadge rank={entry.rank} locale={locale} />
              </div>
              <div className="mt-3 grow space-y-1.5">
                {entry.title && <KindBadge kind={entry.kind} />}
                <p className="text-sm text-pretty wrap-break-word text-muted-foreground">
                  {entry.title || entry.tagline}
                </p>
                {!entry.href && (
                  <p className="text-sm text-muted-foreground">
                    {t("Este projecto já não está público.")}
                  </p>
                )}
              </div>
              <p className="mt-4 flex items-baseline gap-1.5 border-t pt-3">
                <HugeiconsIcon
                  icon={ArrowUp01Icon}
                  className="size-4 self-center text-muted-foreground"
                  aria-hidden
                />
                <span className="font-heading text-xl leading-none font-bold tabular-nums">
                  {entry.score.toLocaleString(formatLocale(locale))}
                </span>
                <span className="text-sm text-muted-foreground">
                  {t(entry.score === 1 ? "apoio" : "apoios")}
                </span>
              </p>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
