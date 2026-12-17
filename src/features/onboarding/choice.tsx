"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface ChoiceProps extends Omit<ComponentProps<"input">, "type"> {
  type: "checkbox" | "radio";
  label: string;
}

/**
 * One answer, as a row the whole width of the card. It is a real checkbox or
 * radio: the keyboard, the screen reader and the form all see the native input.
 */
export function Choice({ label, className, type, ...props }: ChoiceProps) {
  return (
    <label
      className={cn(
        "group flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border bg-background px-4 py-3 text-[0.95rem] font-medium transition-colors",
        "hover:border-foreground/30 has-checked:border-primary has-checked:bg-lime/25",
        "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        "has-disabled:cursor-not-allowed has-disabled:opacity-50 has-disabled:hover:border-border",
        className,
      )}
    >
      <input type={type} className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center border border-foreground/30 text-transparent transition-colors",
          "peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground",
          type === "radio" ? "rounded-full" : "rounded-md",
        )}
      >
        <HugeiconsIcon icon={Tick02Icon} className="size-3.5" strokeWidth={3} />
      </span>
      {label}
    </label>
  );
}
