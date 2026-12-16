"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/components/favorite-heart/favorite-heart.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { type Ref, useImperativeHandle, useRef } from "react";

import { SparkBurst, type SparkBurstHandle } from "@/components/spark-burst/spark-burst";
import { useToggleAnimation } from "@/hooks/use-toggle-animation";
import { POP_KEYFRAMES, PRESS_KEYFRAMES, replay } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FavoriteHeartHandle {
  arm: () => void;
}

interface Props {
  ref?: Ref<FavoriteHeartHandle>;
  active: boolean;
  className?: string;
}

/**
 * The favourite icon: a Coral heart when saved. Saving pops the heart and
 * throws sparks, the same burst the vote button uses. Call `arm()` from the
 * click that toggles it.
 *
 * Drawn inline rather than taken from Hugeicons because it has to fill when
 * active, and the free Hugeicons set is outline only.
 */
export function FavoriteHeart({ ref, active, className }: Props) {
  const icon = useRef<SVGSVGElement>(null);
  const sparks = useRef<SparkBurstHandle>(null);
  const arm = useToggleAnimation(active, {
    onActivate() {
      replay(icon.current, POP_KEYFRAMES, { duration: 450, easing: "ease-out" });
      sparks.current?.burst();
    },
    onDeactivate() {
      replay(icon.current, PRESS_KEYFRAMES, { duration: 200, easing: "ease-out" });
    },
  });
  useImperativeHandle(ref, () => ({ arm }), [arm]);

  return (
    <span className="relative inline-flex">
      <svg
        ref={icon}
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        aria-hidden="true"
        className={cn("size-4", active && "text-coral", className)}
      >
        <path d="M12 20.5S4 15.6 4 9.8A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.2c0 5.8-8 10.7-8 10.7Z" />
      </svg>
      <SparkBurst ref={sparks} delay={100} distance={20} className="text-coral" />
    </span>
  );
}
