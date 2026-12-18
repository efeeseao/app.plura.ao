"use client";

import { type ReactNode } from "react";

import { useTranslations } from "@/features/i18n/use-translations";
import {
  availabilityOptions,
  labelOf,
  stageOptions,
  statusLabel,
} from "@/features/projects/options";
import { cn } from "@/lib/utils";

/**
 * The colours a badge can take. Each is a soft tint with a solid dot; the
 * text keeps the page's own colour, so it reads the same on light and dark.
 */
const tones = {
  neutral: { tint: "bg-muted", dot: "bg-muted-foreground/60" },
  amber: { tint: "bg-amber-400/20", dot: "bg-amber-500" },
  orange: { tint: "bg-orange-400/20", dot: "bg-orange-500" },
  sky: { tint: "bg-sky-400/20", dot: "bg-sky-500" },
  violet: { tint: "bg-violet-400/20", dot: "bg-violet-500" },
  green: { tint: "bg-emerald-400/20", dot: "bg-emerald-500" },
  red: { tint: "bg-coral/20", dot: "bg-coral" },
} as const;

export type BadgeTone = keyof typeof tones;

interface BadgeProps {
  tone?: BadgeTone;
  /** Without the dot, for plain labels such as a category. */
  plain?: boolean;
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
}

/** A short label on a project: what stage it is at, whether it can be tried, where it stands. */
export function Badge({
  tone = "neutral",
  plain = false,
  size = "md",
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        tones[tone].tint,
        className,
      )}
    >
      {!plain && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", tones[tone].dot)}
        />
      )}
      {children}
    </span>
  );
}

const stageTones: Record<string, BadgeTone> = {
  idea: "amber",
  building: "sky",
  prototype: "violet",
  production: "green",
  paused: "neutral",
  discontinued: "red",
};

const availabilityTones: Record<string, BadgeTone> = {
  unavailable: "neutral",
  waitlist: "amber",
  "invite-only": "violet",
  "public-beta": "sky",
  available: "green",
};

const statusTones: Record<string, BadgeTone> = {
  draft: "neutral",
  "in-review": "amber",
  "changes-requested": "orange",
  published: "green",
  rejected: "red",
  withdrawn: "neutral",
  hidden: "red",
};

type Sized = Pick<BadgeProps, "size" | "className">;

/** How far along the project is. Nothing when the owner has not said. */
export function StageBadge({ stage, ...rest }: Sized & { stage: string | null }) {
  const t = useTranslations();
  const label = labelOf(stageOptions, stage);
  return label && stage ? (
    <Badge tone={stageTones[stage] ?? "neutral"} {...rest}>
      {t(label)}
    </Badge>
  ) : null;
}

/** Whether people can try the project today. */
export function AvailabilityBadge({
  availability,
  ...rest
}: Sized & { availability: string | null }) {
  const t = useTranslations();
  const label = labelOf(availabilityOptions, availability);
  return label && availability ? (
    <Badge tone={availabilityTones[availability] ?? "neutral"} {...rest}>
      {t(label)}
    </Badge>
  ) : null;
}

/** Where the project stands with the team, as its owner sees it. */
export function StatusBadge({ status, ...rest }: Sized & { status: string }) {
  const t = useTranslations();
  return (
    <Badge tone={statusTones[status] ?? "neutral"} {...rest}>
      {t(statusLabel(status))}
    </Badge>
  );
}
