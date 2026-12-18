"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/badge/profile-badge.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { badgeLabel } from "@/components/badge/badge-label";
import { BadgeMedal } from "@/components/badge/badge-medal";
import { useTranslations } from "@/features/i18n/use-translations";
import { badgeCatalog, type BadgeKey } from "@/lib/badges";
import { cn } from "@/lib/utils";

/**
 * A featured badge at avatar or inline size, with a tooltip naming it. It is
 * focusable so keyboard and touch users can read the tooltip too.
 */
export function ProfileBadge({
  badgeKey,
  membershipNumber,
  className,
  tooltip = true,
}: {
  badgeKey: BadgeKey;
  membershipNumber?: number;
  className?: string;
  tooltip?: boolean;
}) {
  const t = useTranslations();
  const badge = badgeCatalog[badgeKey];
  const label = badgeLabel(badgeKey, membershipNumber, t);

  return (
    <span
      role="img"
      aria-label={label}
      tabIndex={tooltip ? 0 : undefined}
      className={cn(
        "badge-hover group relative inline-flex size-11 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <BadgeMedal badgeKey={badgeKey} compact className="size-full" />
      {/* Out of the layout until shown, so it never widens the page. */}
      {tooltip && (
        <span className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-20 hidden w-max max-w-52 -translate-x-1/2 animate-in rounded-md bg-foreground px-2.5 py-1.5 text-center text-xs font-medium text-background shadow-lg duration-150 fade-in-0 slide-in-from-bottom-1 group-hover:block group-focus-visible:block">
          {t(badge.name)}
          {membershipNumber && badgeKey.startsWith("founding-")
            ? ` · ${t`Membro #${membershipNumber}`}`
            : ""}
          <span className="block font-normal opacity-75">{t(badge.material)}</span>
        </span>
      )}
    </span>
  );
}
