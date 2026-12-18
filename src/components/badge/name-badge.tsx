"use client";

import { badgeLabel } from "@/components/badge/badge-label";
import { useTranslations } from "@/features/i18n/use-translations";
import { type BadgeKey } from "@/lib/badges";
import { cn } from "@/lib/utils";

/** The material of each badge as a small jewel: light from the top left, its own colour below. */
const jewels: Record<BadgeKey, string> = {
  founder: "from-sky-200 via-cyan-300 to-indigo-400 ring-indigo-400/60",
  maintainer: "from-emerald-200 via-emerald-400 to-emerald-600 ring-emerald-600/60",
  "founding-gold": "from-amber-200 via-amber-400 to-amber-600 ring-amber-600/60",
  "founding-silver": "from-slate-100 via-slate-300 to-slate-500 ring-slate-500/60",
  "founding-stone": "from-stone-500 via-stone-700 to-stone-900 ring-stone-500/70",
};

/**
 * The badge a person chose, beside their name wherever it is written. Small
 * on purpose, and light enough for the browser: the full medal is on the
 * profile. It carries the badge's name for whoever cannot see the colour.
 */
export function NameBadge({
  badgeKey,
  membershipNumber,
  className,
}: {
  badgeKey: BadgeKey | null | undefined;
  membershipNumber?: number;
  className?: string;
}) {
  const t = useTranslations();
  if (!badgeKey) {
    return null;
  }
  const label = badgeLabel(badgeKey, membershipNumber, t);
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      data-name-badge={badgeKey}
      className={cn(
        "inline-block size-[0.85em] shrink-0 rotate-45 rounded-[0.2em] bg-linear-to-br align-baseline ring-1",
        jewels[badgeKey],
        className,
      )}
    />
  );
}
