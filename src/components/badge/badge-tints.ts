/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/badge/badge-tints.ts, AGPL-3.0-only. See NOTICE.md.
 */

import type { BadgeKey } from "@/lib/badges";

/** Each badge's signature colour, used to tint the reveal card and its glow. */
export const badgeTints: Record<BadgeKey, string> = {
  founder: "#3A94FF",
  "founding-gold": "#F4C542",
  "founding-silver": "#9AA6B6",
  "founding-stone": "#FF6A13",
  maintainer: "#34C98F",
};
