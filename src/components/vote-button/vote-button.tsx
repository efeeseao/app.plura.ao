"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/project-summary/project-summary.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { useRef } from "react";

import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { SparkBurst, type SparkBurstHandle } from "@/components/spark-burst/spark-burst";
import { Button } from "@/components/ui/button";
import { useToggleAnimation } from "@/hooks/use-toggle-animation";
import { PRESS_KEYFRAMES, replay } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface VoteButtonProps {
  /** The project's name, for the accessible label. */
  title: string;
  count: number;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * The "apoiar" button: an arrow over the count. Supporting makes the arrow
 * jump, throws sparks and rolls the number up; the button turns Lime.
 */
export function VoteButton({ title, count, active, disabled, onClick }: VoteButtonProps) {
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
      className={cn(
        "relative size-[52px] flex-col gap-0 overflow-visible p-0 text-xs disabled:opacity-100",
        active && "border-lime bg-lime text-navy hover:bg-lime/85 hover:text-navy",
      )}
      aria-label={`${active ? "Retirar apoio a" : "Apoiar"} ${title}: ${count} apoios`}
      aria-pressed={active}
      disabled={disabled}
      onClick={() => {
        arm();
        onClick();
      }}
    >
      <svg
        ref={iconRef}
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-5"
      >
        <path d="M9 19v-7H5l7-8 7 8h-4v7Z" />
      </svg>
      <SparkBurst ref={sparks} delay={150} className="top-[40%] text-navy" />
      <RollingNumber value={count} className="h-4 leading-4 tabular-nums" />
    </Button>
  );
}
