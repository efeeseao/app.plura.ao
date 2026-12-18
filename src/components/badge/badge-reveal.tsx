"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/badge/badge-reveal.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { type CSSProperties, useState } from "react";

import { BadgeMedal } from "@/components/badge/badge-medal";
import { badgeTints } from "@/components/badge/badge-tints";
import type { RevealVariant } from "@/components/badge/reveal-variants";
import { useTranslations } from "@/features/i18n/use-translations";
import { badgeCatalog, type BadgeKey } from "@/lib/badges";
import { cn } from "@/lib/utils";

/** Text start times, counted from the medal's entry; it lands at ~950ms. */
const TEXT_DELAYS = { eyebrow: 750, name: 880, description: 1010 };

/**
 * The "you earned a badge" moment: the full medal plays its entry, then the
 * badge is named underneath, one line after another. Clicking the medal plays
 * it again.
 *
 * `card` sets it in a panel tinted with the badge's colour, with the medal
 * sitting on its top edge; the parent leaves room above for it (`mt-20`).
 */
export function BadgeReveal({
  badgeKey,
  membershipNumber,
  className,
  delayMs = 0,
  variant = "plain",
  reveal = "sequence",
}: {
  badgeKey: BadgeKey;
  membershipNumber?: number;
  className?: string;
  /** Holds the entry back, e.g. until a surrounding card has appeared. */
  delayMs?: number;
  /** `compact`: a small card, the medal on the left and the text beside it. */
  variant?: "plain" | "card" | "compact";
  /** Which entry animation plays (see reveal-variants.ts and badge.css). */
  reveal?: RevealVariant;
}) {
  const t = useTranslations();
  const badge = badgeCatalog[badgeKey];
  const [run, setRun] = useState(0);
  const isFounding = badgeKey.startsWith("founding-");
  const isCard = variant === "card";
  const isCompact = variant === "compact";

  const textDelay = (ms: number) => ({ "--badge-delay": `${ms}ms` }) as CSSProperties;

  const medal = (
    <button
      type="button"
      aria-label={t`Ver outra vez a conquista ${t(badge.name)}`}
      onClick={() => {
        setRun((value) => value + 1);
      }}
      // Replaying is a flourish, not a step: keep it out of the tab order so
      // a dialog's initial focus lands on its real action.
      tabIndex={-1}
      className={cn(
        "badge-hover rounded-full outline-none [perspective:700px] focus-visible:ring-[3px] focus-visible:ring-ring/50",
        isCard && "absolute -top-18 left-1/2 -translate-x-1/2 sm:-top-20",
        isCompact && "shrink-0",
      )}
    >
      <span
        key={run}
        className={cn("badge-intro relative block", isCompact ? "size-20" : "size-36 sm:size-40")}
        style={{ "--badge-intro-delay": `${run ? 0 : delayMs}ms` } as CSSProperties}
      >
        <span aria-hidden="true" className="badge-reveal__glow" />
        <span aria-hidden="true" className="badge-reveal__ring" />
        <BadgeMedal badgeKey={badgeKey} className="relative size-full" />
      </span>
    </button>
  );

  const text = (
    <>
      <p
        className={cn(
          "badge-reveal__text badge-reveal__eyebrow text-xs font-semibold tracking-wide uppercase",
          !isCompact && "mt-4",
        )}
        style={textDelay(TEXT_DELAYS.eyebrow)}
      >
        {t("Nova conquista")}
      </p>
      <p
        className={cn("badge-reveal__text mt-1 font-semibold", isCompact ? "text-base" : "text-lg")}
        style={textDelay(TEXT_DELAYS.name)}
      >
        {t(badge.name)} · {t(badge.material)}
      </p>
      <p
        className="badge-reveal__text mt-1 max-w-xs text-sm text-pretty text-muted-foreground"
        style={textDelay(TEXT_DELAYS.description)}
      >
        {isFounding && membershipNumber
          ? t`É o membro #${membershipNumber}. ${t(badge.description)}`
          : t(badge.description)}
      </p>
    </>
  );

  return (
    <div
      data-reveal={reveal}
      className={cn(
        isCompact
          ? "badge-reveal-card flex items-center gap-4 rounded-xl border px-4 py-4 text-left"
          : "flex flex-col items-center text-center",
        isCard && "badge-reveal-card relative rounded-2xl border px-5 pt-22 pb-6 sm:pt-24",
        className,
      )}
      style={
        {
          "--badge-tint": badgeTints[badgeKey],
          "--badge-intro-delay": `${delayMs}ms`,
        } as CSSProperties
      }
    >
      {medal}
      {isCompact ? <div className="min-w-0">{text}</div> : text}
    </div>
  );
}
