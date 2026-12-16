"use client";

import { Alert02Icon, Loading03Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;

  /** Help that is always there, such as the rule for a new password. */
  hint?: string;
  error?: string;
  /** A link on the label's row, such as "forgot your password?". */
  aside?: ReactNode;
}

/** A labelled input. Its hint and its error are read out with it. */
export function Field({ label, hint, error, aside, type, className, ...props }: FieldProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      <div className="relative">
        <Input
          id={id}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn("h-10", isPassword && "pr-11", className)}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            aria-pressed={revealed}
            aria-label="Mostrar palavra-passe"
            onClick={() => {
              setRevealed((value) => !value);
            }}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <HugeiconsIcon icon={revealed ? ViewOffIcon : ViewIcon} className="size-4.5" />
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** A problem with the form as a whole. Announced when it appears. */
export function FormError({ children }: { children?: string }) {
  return (
    // Empty, it must stay in the page to be announced later, but take no room in the form.
    <div role="alert" className="empty:-mt-4">
      {children && (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm font-medium text-destructive">
          <HugeiconsIcon icon={Alert02Icon} className="mt-0.5 size-4 shrink-0" />
          {children}
        </p>
      )}
    </div>
  );
}

interface SubmitButtonProps extends ComponentProps<typeof Button> {
  /** True while the action runs: the button shows it and cannot be pressed twice. */
  pending: boolean;
}

export function SubmitButton({ pending, children, className, ...props }: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      size="lg"
      aria-disabled={pending}
      {...props}
      className={cn("h-11 w-full", className)}
    >
      {pending && <HugeiconsIcon icon={Loading03Icon} className="animate-spin" />}
      {children}
    </Button>
  );
}
