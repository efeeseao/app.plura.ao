import { MARK_PATHS } from "@/components/brand/logo";
import { getTranslations } from "@/features/i18n/server";

const GUIDE = "#FF795F";

/** The mark taken apart: the two modules, the link between them, and X. */
export async function MarkAnatomy() {
  const t = await getTranslations();
  return (
    <svg
      viewBox="-22 -14 124 96"
      className="h-auto w-full max-w-sm overflow-visible"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        fill="none"
        className="stroke-muted-foreground/50"
        strokeDasharray="2 2"
        strokeWidth="0.5"
      />
      <path d={MARK_PATHS.first} className="fill-navy" />
      <path d={MARK_PATHS.second} className="fill-navy/70" />
      <path d={MARK_PATHS.link} className="fill-lime" />
      {/* X: the side of the link */}
      <g stroke={GUIDE} strokeWidth="0.5">
        <line x1="24" y1="68" x2="40" y2="68" />
        <line x1="24" y1="66" x2="24" y2="70" />
        <line x1="40" y1="66" x2="40" y2="70" />
      </g>
      <text x="32" y="75" textAnchor="middle" fill={GUIDE} className="text-[4.5px] font-semibold">
        X
      </text>
      <g className="fill-muted-foreground text-[4px] font-medium">
        <text x="-18" y="23">
          {t("1 · Módulo")}
        </text>
        <text x="66" y="50">
          {t("2 · Módulo")}
        </text>
        <text x="66" y="30">
          {t("3 · Elo")}
        </text>
      </g>
      <line
        x1="64"
        y1="29"
        x2="41"
        y2="31"
        className="stroke-muted-foreground/60"
        strokeWidth="0.4"
      />
    </svg>
  );
}

/** The mark inside its clear-space zone: one X on every side. */
export function ClearSpace() {
  const corners = [
    [-12, -12],
    [60, 60],
  ] as const;
  return (
    <svg viewBox="-16 -16 96 96" className="h-auto w-full max-w-xs" aria-hidden="true">
      <rect
        x="-12"
        y="-12"
        width="88"
        height="88"
        fill="none"
        stroke={GUIDE}
        strokeDasharray="3 2"
        strokeWidth="0.6"
      />
      <rect x="4" y="4" width="56" height="56" fill={GUIDE} fillOpacity="0.06" />
      {corners.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect
            x={x}
            y={y}
            width="16"
            height="16"
            fill={GUIDE}
            fillOpacity="0.15"
            stroke={GUIDE}
            strokeWidth="0.4"
          />
          <text
            x={x + 8}
            y={y + 10}
            textAnchor="middle"
            fill={GUIDE}
            className="text-[6px] font-semibold"
          >
            X
          </text>
        </g>
      ))}
      <path d={MARK_PATHS.first} className="fill-navy" />
      <path d={MARK_PATHS.second} className="fill-navy" />
      <path d={MARK_PATHS.link} className="fill-lime" />
    </svg>
  );
}
