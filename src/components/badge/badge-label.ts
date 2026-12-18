/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/badge/badge-label.ts, AGPL-3.0-only. See NOTICE.md.
 */

import { type Translate, translations } from "@/features/i18n/translate";
import { badgeCatalog, type BadgeKey } from "@/lib/badges";

/** The badge's accessible name, e.g. "Primeiros 10 · Ouro · Membro #7". */
export function badgeLabel(
  badgeKey: BadgeKey,
  membershipNumber?: number,
  t: Translate = translations("pt"),
) {
  const badge = badgeCatalog[badgeKey];
  const member =
    membershipNumber && badgeKey.startsWith("founding-")
      ? ` · ${t`Membro #${membershipNumber}`}`
      : "";
  return `${t(badge.name)} · ${t(badge.material)}${member}`;
}
