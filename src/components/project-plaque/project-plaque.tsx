"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/project-badge/project-plaque.tsx, AGPL-3.0-only.
 * Changed for Plura: the mark, the palette and the flag (Angola). See NOTICE.md.
 *
 * Project achievements are square plaques. Every plaque shares one anatomy in
 * a 200×200 box: metal frame, enamel panel, the Plura hallmark on the top
 * edge, a symbol, a ribbon in the colours of the Angolan flag and a sweeping
 * glint. project-plaque.css animates all of them through the same classes.
 */

import "./project-plaque.css";

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from "react";

import { MARK_PATHS } from "@/components/brand/logo";
import {
  ANGOLA_BLACK,
  ANGOLA_RED,
  ANGOLA_YELLOW,
  monthOf,
  plaquePeriodLabel,
  starPoints,
} from "@/components/project-plaque/shared";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import { cn } from "@/lib/utils";

export const projectPlaqueKinds = [
  "weekly-top-1",
  "weekly-top-3",
  "weekly-top-10",
  "upvotes-10",
  "upvotes-50",
  "upvotes-100",
  "upvotes-500",
  "staff-pick",
  "project-of-month",
  "pioneer",
] as const;

export type ProjectPlaqueKind = (typeof projectPlaqueKinds)[number];

const spark = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

const NAVY = "#17243A";
const IVORY = "#F4F1EA";
const LIME = "#B9E769";
const CORAL = "#FF795F";

/** The Plura mark. With animated, each module is tagged so the hover can part and rejoin them. */
function Mark({
  animated = false,
  accent = LIME,
  ...box
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  animated?: boolean;
  accent?: string;
}) {
  return (
    <svg {...box} viewBox="0 0 64 64" overflow="visible">
      <path d={MARK_PATHS.first} className={animated ? "project-plaque__m-first" : undefined} />
      <path d={MARK_PATHS.second} className={animated ? "project-plaque__m-second" : undefined} />
      <path
        d={MARK_PATHS.link}
        fill={accent}
        className={animated ? "project-plaque__m-link" : undefined}
      />
    </svg>
  );
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts from 0 up to the value on mount, and again every time play changes. */
function CountUp({ value, play }: { value: number; play: number }) {
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion()) {
      return;
    }
    const start = performance.now();
    const duration = value >= 100 ? 1100 : 800;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [value, play]);

  return shown;
}

/** Eight sparks that fly out from (cx, cy) on hover, like a small firework. */
function Burst({ cx, cy, colors }: { cx: number; cy: number; colors: readonly string[] }) {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <circle
          key={i}
          className="project-plaque__burst"
          cx={cx}
          cy={cy}
          r={i % 2 ? 2.6 : 3.6}
          fill={colors[i % colors.length]}
          style={
            {
              transformOrigin: `${cx}px ${cy}px`,
              "--burst-angle": `${i * 45 + 22.5}deg`,
              "--burst-distance": `${i % 2 ? 32 : 44}px`,
            } as CSSProperties
          }
        />
      ))}
    </>
  );
}

type Frame = readonly [string, string, string, string];

interface Material {
  frame: Frame;
  /** Radial enamel; null uses the animated holographic gradient. */
  panel: readonly [string, string] | null;
  ink: string;
}

const FRAME_STOPS = [0, 0.35, 0.7, 1] as const;
const GOLD_FRAME: Frame = ["#FFF4BE", "#F2C14E", "#A86E0A", "#FFE08A"];
const STEEL_FRAME: Frame = ["#FFFFFF", "#CAD6E6", "#7B8BA3", "#F0F4FA"];

const materials: Record<ProjectPlaqueKind, Material> = {
  // Solid gold: the top spot. The flag is kept for Projecto do mês.
  "weekly-top-1": { frame: GOLD_FRAME, panel: ["#F2BC45", "#B57A10"], ink: "#FFF8E6" },
  "weekly-top-3": {
    frame: ["#FFFFFF", "#D7DEE7", "#7F8C9E", "#F3F6F9"],
    panel: ["#F2F5F9", "#B5C0CD"],
    ink: "#1B2A44",
  },
  "weekly-top-10": {
    frame: ["#FFD9B4", "#D58E52", "#7A4318", "#F5BC88"],
    panel: ["#C97C3F", "#7A4018"],
    ink: "#FFF1E4",
  },
  "upvotes-10": { frame: STEEL_FRAME, panel: ["#FFFFFF", "#E4E0D4"], ink: NAVY },
  "upvotes-50": { frame: STEEL_FRAME, panel: ["#2F466F", NAVY], ink: "#FFFFFF" },
  "upvotes-100": { frame: GOLD_FRAME, panel: ["#D6F59E", "#8DBF3B"], ink: NAVY },
  "upvotes-500": {
    frame: ["#FFFFFF", "#D9E2F0", "#8A97AE", "#F5F8FC"],
    panel: null,
    ink: "#FFFFFF",
  },
  "staff-pick": { frame: GOLD_FRAME, panel: ["#FF9A85", "#D2472B"], ink: "#FFFFFF" },
  // The flag itself: red over black, with the emblem in yellow (see FlagField).
  "project-of-month": { frame: GOLD_FRAME, panel: ["#E5284A", ANGOLA_RED], ink: "#FFFFFF" },
  pioneer: {
    frame: ["#9AA3AE", "#4A5059", "#1D2025", "#6B737D"],
    panel: ["#3A3F46", "#121417"],
    ink: "#FFFFFF",
  },
};

const auras: Partial<Record<ProjectPlaqueKind, "gold" | "holo">> = {
  "weekly-top-1": "gold",
  "upvotes-500": "holo",
};

/**
 * Ribbon treatments compared in the brand manual: the flag (red, with the
 * yellow and black foot), plain white, or per-material colours.
 */
export const plaqueRibbonStyles = ["flag", "white", "material"] as const;
export type PlaqueRibbonStyle = (typeof plaqueRibbonStyles)[number];

interface RibbonColors {
  top: string;
  bottom: string;
  tail: string;
  text: string;
  flagFoot: boolean;
}

const FLAG_RIBBON: RibbonColors = {
  top: "#E5284A",
  bottom: ANGOLA_RED,
  tail: "#8F0621",
  text: "#FFFFFF",
  flagFoot: true,
};
const NAVY_RIBBON: RibbonColors = {
  top: "#2F466F",
  bottom: NAVY,
  tail: "#0F1929",
  text: "#FFFFFF",
  flagFoot: false,
};
const WHITE_RIBBON: RibbonColors = {
  top: "#FFFFFF",
  bottom: "#EBE7DC",
  tail: "#CFC9BB",
  text: NAVY,
  flagFoot: false,
};

const materialRibbons: Record<ProjectPlaqueKind, RibbonColors> = {
  "weekly-top-1": NAVY_RIBBON,
  "weekly-top-3": NAVY_RIBBON,
  "weekly-top-10": NAVY_RIBBON,
  "upvotes-10": NAVY_RIBBON,
  "upvotes-50": WHITE_RIBBON,
  "upvotes-100": NAVY_RIBBON,
  "upvotes-500": {
    top: "#232A38",
    bottom: "#10141C",
    tail: "#10141C",
    text: "#FFFFFF",
    flagFoot: false,
  },
  "staff-pick": WHITE_RIBBON,
  "project-of-month": NAVY_RIBBON,
  pioneer: { top: CORAL, bottom: "#D2472B", tail: "#D2472B", text: "#FFFFFF", flagFoot: false },
};

function ribbonColors(style: PlaqueRibbonStyle, kind: ProjectPlaqueKind): RibbonColors {
  if (style === "white") {
    return WHITE_RIBBON;
  }
  if (style === "material") {
    return materialRibbons[kind];
  }
  return FLAG_RIBBON;
}

/** The foot of a flag ribbon: a yellow line over a black band. */
function FlagFoot({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <>
      <rect x={x} y={y} width={width} height={1.6} fill={ANGOLA_YELLOW} />
      <rect x={x} y={y + 1.6} width={width} height={9} fill={ANGOLA_BLACK} />
    </>
  );
}

/** Drawn on the enamel, under the symbol: the black lower half that makes a red panel read as Angola. */
function FlagField({ kind }: { kind: ProjectPlaqueKind }) {
  if (kind !== "project-of-month") {
    return null;
  }
  return <rect x={21} y={84} width={158} height={95} fill={ANGOLA_BLACK} />;
}

const fallbackRibbon: Record<ProjectPlaqueKind, string> = {
  "weekly-top-1": "1º DA SEMANA",
  "weekly-top-3": "TOP 3 DA SEMANA",
  "weekly-top-10": "TOP 10 DA SEMANA",
  "upvotes-10": "APOIOS",
  "upvotes-50": "APOIOS",
  "upvotes-100": "APOIOS",
  "upvotes-500": "APOIOS",
  "staff-pick": "ESCOLHA DA EQUIPA",
  "project-of-month": "PROJECTO DO MÊS",
  pioneer: "PIONEIRO",
};

const upvoteTargets = {
  "upvotes-10": 10,
  "upvotes-50": 50,
  "upvotes-100": 100,
  "upvotes-500": 500,
} as const;

const FONT = "var(--font-inter), Inter, system-ui, sans-serif";

function Numeral({ y, size, children }: { y: number; size: number; children: ReactNode }) {
  return (
    <text
      x="100"
      y={y}
      textAnchor="middle"
      fontFamily={FONT}
      fontWeight="700"
      fontSize={size}
      letterSpacing="-2"
    >
      {children}
    </text>
  );
}

interface SymbolProps {
  kind: ProjectPlaqueKind;
  rank?: number;
  number?: number;
  period?: string | null;
  play: number;
}

function PlaqueSymbol({ kind, rank, number, period, play }: SymbolProps) {
  switch (kind) {
    case "weekly-top-1":
      return (
        <>
          {/* The crown only drops in on hover: drawn at rest it was too fussy
              at sidebar size, so the plaque is just 1º. */}
          <g className="project-plaque__crown">
            <path d="M82 54 L84 37 L92 45 L100 31 L108 45 L116 37 L118 54 Z" />
            <rect x="82" y="54" width="36" height="4.5" rx="1.5" />
            <circle cx="100" cy="31" r="2.8" fill={ANGOLA_RED} />
            <circle cx="84" cy="37" r="2.2" fill={ANGOLA_BLACK} />
            <circle cx="116" cy="37" r="2.2" fill={ANGOLA_BLACK} />
          </g>
          <g className="project-plaque__lift">
            <Numeral y={106} size={66}>
              1
              <tspan fontSize="32" dy="-30" dx="2">
                º
              </tspan>
            </Numeral>
          </g>
        </>
      );
    case "weekly-top-3":
    case "weekly-top-10":
      return (
        <>
          {/* Podium: one block, the middle step highest. On hover the place
              rolls over like a scoreboard and the podium takes the landing. */}
          <path
            className="project-plaque__podium"
            opacity=".9"
            d="M64 44 H86 V32 H114 V50 H136 V62 H64 Z"
          />
          <g className="project-plaque__rank">
            <Numeral y={124} size={62}>
              {rank ?? (kind === "weekly-top-3" ? 3 : 10)}
              <tspan fontSize="28" dy="-24" dx="1">
                º
              </tspan>
            </Numeral>
          </g>
          <path
            className="project-plaque__pop"
            d={spark(50, 86, 7)}
            style={{ animationDelay: ".42s" }}
          />
          <path
            className="project-plaque__pop"
            d={spark(150, 80, 6)}
            style={{ animationDelay: ".5s" }}
          />
          <path
            className="project-plaque__pop"
            d={spark(146, 114, 4.5)}
            style={{ animationDelay: ".58s" }}
          />
        </>
      );
    case "upvotes-10":
    case "upvotes-50":
    case "upvotes-100":
    case "upvotes-500": {
      const value = number ?? upvoteTargets[kind];
      return (
        <>
          {/* The same arrow as the vote button. On hover it launches; from
              100 up it fires a flame and bursts at the top. */}
          {value >= 100 && (
            <Burst
              cx={100}
              cy={46}
              colors={
                kind === "upvotes-500"
                  ? ["#59F3FF", "#FF7AD9", "#FFD66B", "#FFFFFF"]
                  : [ANGOLA_YELLOW, "#FFFFFF"]
              }
            />
          )}
          <g className="project-plaque__launch">
            {value >= 100 && (
              <g className="project-plaque__flame">
                <path d="M90 80 Q100 108 110 80 Z" fill="#FF8A1F" />
                <path d="M95 80 Q100 96 105 80 Z" fill="#FFE08A" />
              </g>
            )}
            <g className="project-plaque__arrow">
              <path d="M100 30 L128 62 Q130 65 126 65 L112 65 L112 76 Q112 79 109 79 L91 79 Q88 79 88 76 L88 65 L74 65 Q70 65 72 62 Z" />
            </g>
          </g>
          <circle
            className="project-plaque__rise"
            cx="62"
            cy="88"
            r="2.6"
            opacity=".8"
            style={{ animationDelay: ".2s" }}
          />
          <circle
            className="project-plaque__rise"
            cx="140"
            cy="92"
            r="2.2"
            opacity=".8"
            style={{ animationDelay: "1.1s" }}
          />
          <circle
            className="project-plaque__rise"
            cx="150"
            cy="70"
            r="1.8"
            opacity=".8"
            style={{ animationDelay: "1.8s" }}
          />
          <Numeral y={124} size={value >= 100 ? 40 : 46}>
            <CountUp value={value} play={play} />
          </Numeral>
        </>
      );
    }
    case "staff-pick":
      return (
        <>
          {/* On hover the two modules part and snap back, then the seal pops
              and its check is drawn again. */}
          <Mark x={62} y={36} width={76} height={76} animated accent={NAVY} />
          <g className="project-plaque__seal">
            <circle cx="140" cy="106" r="14" fill={LIME} stroke="#fff" strokeWidth="3" />
            <path
              className="project-plaque__check"
              pathLength={1}
              d="M133.5 106 l4.5 4.5 8.5 -9.5"
              fill="none"
              stroke={NAVY}
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <path
            className="project-plaque__twinkle"
            d={spark(52, 52, 7)}
            fill="#fff"
            style={{ animationDelay: ".8s" }}
          />
        </>
      );
    case "project-of-month": {
      // The flag re-centred on the plaque: the cogwheel of the emblem as a
      // ring on the line where red meets black, the star above the month.
      // On hover the cogwheel turns around the number.
      const month = number ?? monthOf(period);
      return (
        <>
          <circle
            className="project-plaque__orbit"
            cx="100"
            cy="84"
            r="44"
            fill="none"
            stroke={ANGOLA_YELLOW}
            strokeWidth="7"
            strokeDasharray="6.91 6.91"
          />
          <polygon
            className="project-plaque__star"
            points={starPoints(100, 58, 10)}
            fill={ANGOLA_YELLOW}
          />
          {month !== null && (
            <text
              x="100"
              y="112"
              textAnchor="middle"
              fontFamily={FONT}
              fontWeight="700"
              fontSize="46"
              letterSpacing="-2"
              stroke={ANGOLA_BLACK}
              strokeWidth="6"
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {month}
            </text>
          )}
        </>
      );
    }
    case "pioneer":
      return (
        <>
          <path d="M78 36 V120" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          {/* The flag waves on hover: the stylesheet animates the path shape. */}
          <path
            className="project-plaque__flag"
            d="M81 40 Q100 32 112 40 T140 42 V78 Q126 86 112 78 T81 76 Z"
            fill={CORAL}
          />
          <path
            className="project-plaque__flag project-plaque__glow"
            d="M81 40 Q100 32 112 40 T140 42 V78 Q126 86 112 78 T81 76 Z"
            fill="none"
            stroke="#FFD0C4"
            strokeWidth="2"
          />
          {number !== undefined && (
            <text
              x="114"
              y="118"
              textAnchor="middle"
              fontFamily={FONT}
              fontWeight="700"
              fontSize="28"
            >
              #{number}
            </text>
          )}
        </>
      );
  }
}

interface ProjectPlaqueProps {
  kind: ProjectPlaqueKind;
  /** Ribbon treatment; the brand manual compares all three. */
  ribbon?: PlaqueRibbonStyle;
  /** A week (`2026-W46`) or month (`2026-11`); becomes the ribbon text. */
  period?: string | null;
  /** The exact weekly place, for top-3 and top-10. */
  rank?: number;
  /** The launch order for pioneer, the month for project of the month, or the upvote figure. */
  number?: number;
  className?: string;
}

/**
 * One project achievement. The plaque tilts toward the pointer. An ancestor
 * with `.plaque-intro` plays the drop-in entry (stagger it with
 * `--plaque-intro-delay`).
 */
export function ProjectPlaque({
  kind,
  period,
  rank,
  number,
  ribbon: ribbonStyle = "flag",
  className,
}: ProjectPlaqueProps) {
  const id = `plaque${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const material = materials[kind];
  const locale = useLocale();
  const t = useTranslations();
  const label = plaquePeriodLabel(period, locale) ?? t(fallbackRibbon[kind]);
  const rib = ribbonColors(ribbonStyle, kind);
  // Bumped on every hover so the upvote count runs again.
  const [play, setPlay] = useState(0);

  function tilt(event: PointerEvent<HTMLSpanElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--plaque-rx", `${(-y * 22).toFixed(1)}deg`);
    event.currentTarget.style.setProperty("--plaque-ry", `${(x * 22).toFixed(1)}deg`);
  }

  function untilt(event: PointerEvent<HTMLSpanElement>) {
    event.currentTarget.style.removeProperty("--plaque-rx");
    event.currentTarget.style.removeProperty("--plaque-ry");
  }

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("project-plaque relative inline-block size-32 shrink-0", className)}
      data-kind={kind}
      data-aura={auras[kind]}
      onPointerEnter={() => {
        setPlay((n) => n + 1);
      }}
      onPointerMove={tilt}
      onPointerLeave={untilt}
    >
      <span className="project-plaque__body block size-full">
        <svg viewBox="0 0 200 200" className="block size-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-f`} x1="0" y1="0" x2="1" y2="1">
              {material.frame.map((color, i) => (
                <stop key={i} offset={FRAME_STOPS[i]} stopColor={color} />
              ))}
            </linearGradient>
            {material.panel ? (
              <radialGradient id={`${id}-p`} cx=".35" cy=".25" r="1">
                <stop stopColor={material.panel[0]} />
                <stop offset="1" stopColor={material.panel[1]} />
              </radialGradient>
            ) : (
              <linearGradient id={`${id}-p`} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#3A7BFF" />
                <stop offset=".3" stopColor="#9B5CFF" />
                <stop offset=".55" stopColor="#FF5FA2" />
                <stop offset=".8" stopColor="#FFB547" />
                <stop offset="1" stopColor="#24C8D8" />
                <animateTransform
                  attributeName="gradientTransform"
                  type="rotate"
                  from="0 .5 .5"
                  to="360 .5 .5"
                  dur="9s"
                  repeatCount="indefinite"
                />
              </linearGradient>
            )}
            <linearGradient id={`${id}-r`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={rib.top} />
              <stop offset="1" stopColor={rib.bottom} />
            </linearGradient>
            <linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="0">
              <stop stopColor="#fff" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <pattern id={`${id}-d`} width="10" height="10" patternUnits="userSpaceOnUse">
              <circle cx="5" cy="5" r="1" fill="#fff" opacity=".16" />
            </pattern>
            <clipPath id={`${id}-c`}>
              <rect x="8" y="8" width="184" height="184" rx="40" />
            </clipPath>
            <clipPath id={`${id}-pc`}>
              <rect x="21" y="21" width="158" height="158" rx="29" />
            </clipPath>
            <clipPath id={`${id}-rc`}>
              <rect x="14" y="134" width="172" height="38" rx="5" />
            </clipPath>
            <filter id={`${id}-e`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="1.2" floodColor="#000" floodOpacity=".35" />
            </filter>
          </defs>

          {/* Frame and enamel panel */}
          <rect x="8" y="8" width="184" height="184" rx="40" fill={`url(#${id}-f)`} />
          <rect
            x="9.5"
            y="9.5"
            width="181"
            height="181"
            rx="38.5"
            fill="none"
            stroke="#fff"
            strokeOpacity=".7"
          />
          <rect x="21" y="21" width="158" height="158" rx="29" fill={`url(#${id}-p)`} />
          <g clipPath={`url(#${id}-pc)`}>
            <FlagField kind={kind} />
          </g>
          <rect x="21" y="21" width="158" height="158" rx="29" fill={`url(#${id}-d)`} />
          <rect
            x="21"
            y="21"
            width="158"
            height="158"
            rx="29"
            fill="none"
            stroke="#000"
            strokeOpacity=".22"
            strokeWidth="2"
          />

          <g filter={`url(#${id}-e)`} fill={material.ink}>
            <PlaqueSymbol kind={kind} rank={rank} number={number} period={period} play={play} />
          </g>

          {/* Ribbon; the flag style adds the yellow and black foot */}
          <polygon points="2,136 20,140 20,172 2,176 11,156" fill={rib.tail} />
          <polygon points="198,136 180,140 180,172 198,176 189,156" fill={rib.tail} />
          <polygon points="14,140 20,140 20,146" fill="#000" opacity=".35" />
          <polygon points="186,140 180,140 180,146" fill="#000" opacity=".35" />
          <g clipPath={`url(#${id}-rc)`}>
            <rect x="14" y="134" width="172" height="38" fill={`url(#${id}-r)`} />
            {rib.flagFoot && <FlagFoot x={14} y={161.4} width={172} />}
          </g>
          <rect
            x="14"
            y="134"
            width="172"
            height="38"
            rx="5"
            fill="none"
            stroke="#fff"
            strokeOpacity=".35"
          />
          <text
            x="100"
            y={rib.flagFoot ? 153 : 157.5}
            textAnchor="middle"
            fontFamily={FONT}
            fontWeight="700"
            fontSize={label.length > 16 ? 11.5 : 13}
            letterSpacing="1.4"
            fill={rib.text}
          >
            {label}
          </text>

          {/* Hallmark: the Plura mark, stamped on the top edge of every plaque */}
          <rect
            x="85"
            y="1"
            width="30"
            height="28"
            rx="8"
            fill={NAVY}
            stroke={`url(#${id}-f)`}
            strokeWidth="2.5"
          />
          <g fill={IVORY}>
            <Mark x={91} y={6} width={18} height={18} />
          </g>

          <g clipPath={`url(#${id}-c)`} pointerEvents="none">
            <g transform="rotate(20 100 100)">
              <rect
                className="project-plaque__glint"
                x="-10"
                y="-30"
                width="46"
                height="270"
                fill={`url(#${id}-s)`}
              />
            </g>
          </g>
        </svg>
      </span>
    </span>
  );
}
