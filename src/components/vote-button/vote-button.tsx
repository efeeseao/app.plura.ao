"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/project-summary/project-summary.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { useRef } from "react";

import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { SparkBurst, type SparkBurstHandle } from "@/components/spark-burst/spark-burst";
import { Button } from "@/components/ui/button";
import { formatLocale } from "@/features/i18n/locale";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import { formatScore } from "@/features/votes/score";
import { useToggleAnimation } from "@/hooks/use-toggle-animation";
import { PRESS_KEYFRAMES, replay } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface VoteButtonProps {
  /** Project name or announcement title, for the accessible label. */
  title: string;
  count: number;
  active: boolean;
  pending?: boolean;
  unavailable?: string;
  wide?: boolean;
  className?: string;
  onClick: () => void;
}

/**
 * The "apoiar" button: an arrow and a count. Supporting makes the arrow
 * jump, throws sparks and rolls the number up; the button turns Lime.
 */
export function VoteButton({
  title,
  count,
  active,
  pending,
  unavailable,
  wide = false,
  className,
  onClick,
}: VoteButtonProps) {
  const t = useTranslations();
  const locale = formatLocale(useLocale());
  const action = t(active ? "Retirar apoio" : "Apoiar");
  const formattedCount = count.toLocaleString(locale);
  const label = count === 1 ? t("1 apoio") : t`${formattedCount} apoios`;
  const pressedLabel = active
    ? t`Retirar apoio a ${title}: ${label}`
    : t`Apoiar ${title}: ${label}`;
  const iconRef = useRef<SVGSVGElement>(null);
  const sparks = useRef<SparkBurstHandle>(null);
  const arm = useToggleAnimation(active, {
    onActivate() {
      replay(
        iconRef.current,
        [
          { transform: "translateY(0) scale(1)", easing: "ease-in-out" },
          {
            transform: "translateY(-9px) scale(1.1)",
            offset: 0.36,
            easing: "cubic-bezier(0.3, 1.6, 0.5, 1)",
          },
          { transform: "translateY(0) scale(1)" },
        ],
        { duration: 500 },
      );
      sparks.current?.burst();
    },
    onDeactivate() {
      replay(iconRef.current, PRESS_KEYFRAMES, { duration: 200, easing: "ease-out" });
    },
  });

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className={cn(
        "relative z-10 min-w-12 overflow-visible font-semibold text-foreground",
        wide && "h-10 w-full justify-between px-3",
        active &&
          "border-lime bg-lime text-navy hover:bg-lime/85 hover:text-navy dark:border-lime dark:bg-lime dark:hover:bg-lime/85",
        unavailable && "disabled:opacity-80",
        className,
      )}
      aria-label={unavailable ? t`${title}: ${label}` : pressedLabel}
      aria-pressed={unavailable ? undefined : active}
      title={unavailable ?? action}
      aria-description={unavailable}
      disabled={unavailable !== undefined || pending === true}
      aria-busy={pending}
      onClick={() => {
        arm();
        onClick();
      }}
    >
      <span className="inline-flex items-center gap-1.5" aria-hidden="true">
        <svg
          ref={iconRef}
          viewBox="0 0 24 24"
          fill={active ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
          aria-hidden="true"
          className="size-4"
        >
          <path d="M9 19v-7H5l7-8 7 8h-4v7Z" />
        </svg>
        {wide && (unavailable ? t("Apoios") : action)}
      </span>
      <SparkBurst ref={sparks} delay={150} className="top-[40%] text-navy" />
      <span aria-hidden="true" className="tabular-nums">
        {count < 1000 ? (
          <RollingNumber value={count} className="h-4 leading-4" />
        ) : (
          formatScore(count, locale)
        )}
      </span>
    </Button>
  );
}
