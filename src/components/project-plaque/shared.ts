/*
 * Pieces shared by the plaque (a client component) and the embed banner
 * (rendered on the server), so neither has to import from the other.
 */

import { formatLocale, type Locale } from "@/features/i18n/locale";
import { translations } from "@/features/i18n/translate";

/** The Angolan flag: red over black, with the emblem in yellow. */
export const ANGOLA_RED = "#CC092F";
export const ANGOLA_BLACK = "#000000";
export const ANGOLA_YELLOW = "#FFCB00";

/** Five-point star centred on (cx, cy), outer radius r, as SVG polygon points. */
export function starPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const radius = i % 2 ? r * 0.42 : r;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

const monthNames = [
  "JANEIRO",
  "FEVEREIRO",
  "MARÇO",
  "ABRIL",
  "MAIO",
  "JUNHO",
  "JULHO",
  "AGOSTO",
  "SETEMBRO",
  "OUTUBRO",
  "NOVEMBRO",
  "DEZEMBRO",
] as const;

/** The month (1 to 12) of a `2026-11` period, or null for anything else. */
export function monthOf(period: string | null | undefined) {
  const match = /^\d{4}-(\d{2})$/.exec(period ?? "");
  const month = Number(match?.[1]);
  return month >= 1 && month <= 12 ? month : null;
}

/** `2026-W46` → `SEMANA 46 · 2026`, `2026-11` → `NOVEMBRO 2026`. */
export function plaquePeriodLabel(period: string | null | undefined, locale: Locale = "pt") {
  if (!period) {
    return null;
  }
  const week = /^(\d{4})-W(\d{2})$/.exec(period);
  if (week) {
    return translations(locale)`SEMANA ${Number(week[2])} · ${week[1] ?? ""}`;
  }
  const month = monthOf(period);
  if (month === null) return null;
  const name =
    locale === "en"
      ? new Intl.DateTimeFormat(formatLocale(locale), { month: "long", timeZone: "UTC" })
          .format(new Date(Date.UTC(2000, month - 1, 1)))
          .toUpperCase()
      : monthNames[month - 1];
  return name ? `${name} ${period.slice(0, 4)}` : null;
}
