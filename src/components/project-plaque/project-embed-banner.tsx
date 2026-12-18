/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/project-badge/project-embed-banner.tsx, AGPL-3.0-only.
 * Changed for Plura: the mark, the palette and the flag (Angola). See NOTICE.md.
 *
 * Banners a project puts on its own site, like "Featured on …" badges. Each
 * is one self-contained 250×54 SVG with no CSS, web fonts or scripts, so the
 * same markup can later be served as an image and look the same anywhere.
 * Every banner carries a sliver of the Angolan flag on the right edge, except
 * the upvote banner, which carries the live count instead.
 */

import { MARK_PATHS } from "@/components/brand/logo";
import {
  ANGOLA_BLACK,
  ANGOLA_RED,
  ANGOLA_YELLOW,
  starPoints,
} from "@/components/project-plaque/shared";
import { formatLocale, type Locale } from "@/features/i18n/locale";
import { translations } from "@/features/i18n/translate";

export const embedBannerKinds = [
  "featured",
  "upvotes",
  "weekly-top-1",
  "weekly-top-3",
  "weekly-top-10",
  "staff-pick",
  "project-of-month",
] as const;

export type EmbedBannerKind = (typeof embedBannerKinds)[number];
export type EmbedBannerTheme = "light" | "dark";

const NAVY = "#17243A";
const IVORY = "#F4F1EA";
const LIME = "#B9E769";
const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

const themes = {
  light: {
    bg: "#FFFFFF",
    fg: NAVY,
    muted: "#5A6478",
    line: "#DDD8CC",
    tile: NAVY,
    tileInk: IVORY,
    accent: NAVY,
  },
  dark: {
    bg: "#0F1929",
    fg: IVORY,
    muted: "#A4AEBE",
    line: "#2A3A57",
    tile: IVORY,
    tileInk: NAVY,
    accent: LIME,
  },
} as const;

const monthsShort = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
] as const;

function periodShort(locale: Locale, period?: string) {
  if (!period) {
    return "";
  }
  const week = /^(\d{4})-W(\d{2})$/.exec(period);
  if (week) {
    return ` · ${locale === "en" ? "W" : "S"}${Number(week[2])} ${week[1] ?? ""}`;
  }
  const month = /^(\d{4})-(\d{2})$/.exec(period);
  const index = Number(month?.[2]) - 1;
  const localMonth = monthsShort[index];
  const name =
    locale === "en" && localMonth
      ? new Intl.DateTimeFormat(formatLocale(locale), { month: "short", timeZone: "UTC" })
          .format(new Date(Date.UTC(2000, index, 1)))
          .toUpperCase()
      : localMonth;
  return name && month ? ` · ${name} ${month[1] ?? ""}` : "";
}

/** The small line above the name: what the banner says about the project. */
export function embedBannerLabel(
  kind: EmbedBannerKind,
  period?: string,
  rank?: number,
  locale: Locale = "pt",
) {
  const t = translations(locale);
  switch (kind) {
    case "featured":
      return t("PUBLICADO NA");
    case "upvotes":
      return t("APOIE NA");
    case "weekly-top-1":
      return t("1º DA SEMANA") + periodShort(locale, period);
    case "weekly-top-3":
    case "weekly-top-10":
      return (
        t`${rank ?? (kind === "weekly-top-3" ? 3 : 10)}º DA SEMANA` + periodShort(locale, period)
      );
    case "staff-pick":
      return t("ESCOLHA DA EQUIPA");
    case "project-of-month":
      return t("PROJECTO DO MÊS") + periodShort(locale, period);
  }
}

function Mark({ x, y, size, accent }: { x: number; y: number; size: number; accent: string }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 64 64">
      <path d={MARK_PATHS.first} />
      <path d={MARK_PATHS.second} />
      <path d={MARK_PATHS.link} fill={accent} />
    </svg>
  );
}

/** Award tiles reuse the plaque materials, shrunk to a 34px square. */
const awardTiles: Partial<Record<EmbedBannerKind, { frame: string; panel: string; ink: string }>> =
  {
    "weekly-top-1": { frame: "#F2C14E", panel: "#D99A1E", ink: "#FFFFFF" },
    "weekly-top-3": { frame: "#C4CCD7", panel: "#E9EDF2", ink: "#1B2A44" },
    "weekly-top-10": { frame: "#D58E52", panel: "#A35F2C", ink: "#FFF1E4" },
    "staff-pick": { frame: "#F2C14E", panel: "#E9603F", ink: "#FFFFFF" },
    "project-of-month": { frame: "#F2C14E", panel: ANGOLA_RED, ink: "#FFFFFF" },
  };

function Tile({
  kind,
  theme,
  rank,
}: {
  kind: EmbedBannerKind;
  theme: EmbedBannerTheme;
  rank?: number;
}) {
  const award = awardTiles[kind];
  if (!award) {
    const t = themes[theme];
    return (
      <>
        <rect x="10" y="10" width="34" height="34" rx="8" fill={t.tile} />
        <g fill={t.tileInk}>
          <Mark x={16} y={16} size={22} accent={LIME} />
        </g>
      </>
    );
  }
  return (
    <>
      <rect x="10" y="10" width="34" height="34" rx="9" fill={award.frame} />
      <rect x="13" y="13" width="28" height="28" rx="6.5" fill={award.panel} />
      <g fill={award.ink}>
        {(kind === "weekly-top-1" || kind === "weekly-top-3" || kind === "weekly-top-10") && (
          <text
            x="27"
            y="32.5"
            textAnchor="middle"
            fontFamily={FONT}
            fontWeight="700"
            fontSize="15"
          >
            {kind === "weekly-top-1" ? 1 : (rank ?? (kind === "weekly-top-3" ? 3 : 10))}
          </text>
        )}
        {kind === "staff-pick" && <Mark x={19} y={19} size={16} accent={NAVY} />}
        {kind === "project-of-month" && (
          /* The plaque's flag field shrunk to the tile: red over black, the star on the line. */
          <>
            <path
              d="M13 27h28v7.5a6.5 6.5 0 0 1-6.5 6.5h-15a6.5 6.5 0 0 1-6.5-6.5z"
              fill={ANGOLA_BLACK}
            />
            <polygon points={starPoints(27, 27, 6.5)} fill={ANGOLA_YELLOW} />
          </>
        )}
      </g>
    </>
  );
}

/** A sliver of the Angolan flag: red over black, the star and the cogwheel in yellow. */
function FlagEdge({ clipId }: { clipId: string }) {
  return (
    <g clipPath={`url(#${clipId})`}>
      <rect x="222" y="0" width="28" height="27" fill={ANGOLA_RED} />
      <rect x="222" y="27" width="28" height="27" fill={ANGOLA_BLACK} />
      <circle
        cx="236"
        cy="27"
        r="8.5"
        fill="none"
        stroke={ANGOLA_YELLOW}
        strokeWidth="2"
        strokeDasharray="2.225 2.225"
      />
      <polygon points={starPoints(236, 27, 4.6)} fill={ANGOLA_YELLOW} />
    </g>
  );
}

interface ProjectEmbedBannerProps {
  locale?: Locale;
  kind: EmbedBannerKind;
  theme?: EmbedBannerTheme;
  /** Upvote total, for the `upvotes` banner. */
  count?: number;
  /** `2026-W46` or `2026-11`. */
  period?: string;
  /** Exact weekly place, for top-3 and top-10. */
  rank?: number;
  className?: string;
}

export function ProjectEmbedBanner({
  kind,
  theme = "light",
  locale = "pt",
  count = 0,
  period,
  rank,
  className,
}: ProjectEmbedBannerProps) {
  const t = themes[theme];
  const clipId = `embed-${kind}-${theme}`;
  const label = embedBannerLabel(kind, period, rank, locale);
  const translate = translations(locale);
  const isUpvotes = kind === "upvotes";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="250"
      height="54"
      viewBox="0 0 250 54"
      role="img"
      aria-label={`${label} Plura${isUpvotes ? `: ${translate`${count} apoios`}` : ""}`}
      className={className}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0.5" y="0.5" width="249" height="53" rx="10" />
        </clipPath>
      </defs>
      <rect x="0.5" y="0.5" width="249" height="53" rx="10" fill={t.bg} stroke={t.line} />
      <Tile kind={kind} theme={theme} rank={rank} />
      <text
        x="54"
        y="23"
        fontFamily={FONT}
        fontSize="8.5"
        fontWeight="600"
        letterSpacing=".9"
        fill={t.muted}
      >
        {label}
      </text>
      <text
        x="54"
        y="41"
        fontFamily={FONT}
        fontSize="18"
        fontWeight="600"
        letterSpacing="-.4"
        fill={t.fg}
      >
        Plura
      </text>
      {isUpvotes ? (
        <g fill={t.accent}>
          <path transform="translate(204 9) scale(.75)" d="M9 18v-6H5l7-7 7 7h-4v6H9z" />
          <text x="213" y="42" textAnchor="middle" fontFamily={FONT} fontSize="13" fontWeight="700">
            {count}
          </text>
        </g>
      ) : (
        <FlagEdge clipId={clipId} />
      )}
    </svg>
  );
}
