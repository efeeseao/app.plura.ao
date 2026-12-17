"use client";

import { ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { supportAnnouncement } from "@/features/announcements/actions";
import { supportsLabel } from "@/features/announcements/rules";
import { cn } from "@/lib/utils";

interface SupportButtonProps {
  announcementId: string;
  title: string;
  count: number;
  supported: boolean;
  /** The viewer's own project: shown, never clickable. */
  own: boolean;
  /** False once the announcement's week has closed: the count is final. */
  open: boolean;
}

const box =
  "relative z-10 flex h-[5.125rem] w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border bg-background";

/** Supports an announcement, or takes the support back. One per person. */
export function SupportButton({
  announcementId,
  title,
  count,
  supported,
  own,
  open,
}: SupportButtonProps) {
  const router = useRouter();
  const [state, setState] = useState({ count, supported });
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const number = (
    <span className="font-heading text-sm leading-5 font-extrabold tabular-nums">
      {state.count}
      <span className="sr-only"> {state.count === 1 ? "apoio" : "apoios"}</span>
    </span>
  );
  if (!open) {
    return (
      <p
        className={cn(box, "text-muted-foreground")}
        title={`${supportsLabel(state.count)} no fecho`}
      >
        <span className="text-foreground">{number}</span>
        <span aria-hidden="true" className="text-[0.6875rem] leading-4">
          {state.count === 1 ? "apoio" : "apoios"}
        </span>
      </p>
    );
  }

  return (
    <div className="relative z-10 flex shrink-0 flex-col items-center gap-1">
      <button
        type="button"
        disabled={own || pending}
        aria-pressed={state.supported}
        aria-label={`${state.supported ? "Retirar o apoio a" : "Apoiar"} ${title}`}
        title={
          own
            ? "Não pode apoiar um anúncio do seu projecto"
            : state.supported
              ? "Retirar o apoio"
              : "Apoiar este anúncio"
        }
        className={cn(
          box,
          "transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
          own && "opacity-50",
          state.supported
            ? "border-lime bg-lime text-navy"
            : "text-muted-foreground enabled:hover:border-foreground/40 enabled:hover:text-foreground",
        )}
        onClick={() => {
          const next = !state.supported;
          const before = state;
          setError(undefined);
          // Shown at once; put back if the server refuses.
          setState({ supported: next, count: state.count + (next ? 1 : -1) });
          startTransition(async () => {
            const result = await supportAnnouncement({ announcementId, supported: next });
            if (result.ok) {
              setState({ supported: result.supported, count: result.count });
            } else if ("goTo" in result) {
              setState(before);
              router.push(result.goTo);
            } else {
              setState(before);
              setError(result.error);
            }
          });
        }}
      >
        <HugeiconsIcon
          icon={ArrowUp01Icon}
          strokeWidth={2.5}
          className="size-5"
          aria-hidden="true"
        />
        <span className={state.supported ? "text-navy" : "text-foreground"}>{number}</span>
      </button>
      <p role="alert" className="max-w-28 text-center text-xs text-destructive empty:hidden">
        {error}
      </p>
    </div>
  );
}
