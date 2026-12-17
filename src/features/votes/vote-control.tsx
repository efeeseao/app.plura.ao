"use client";

import { ArrowDown01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { castVote } from "@/features/votes/actions";
import {
  formatScore,
  nextVote,
  scoreAfter,
  type VoteState,
  type VoteValue,
} from "@/features/votes/rules";
import { cn } from "@/lib/utils";

interface VoteControlProps {
  projectId: string;
  projectName: string;
  score: number;
  vote: VoteState;
  /** The viewer's own project: the balance shows, the arrows do not work. */
  own?: boolean;
  /** `box` stands beside a project in a list; `bar` is the wide one on a project's page. */
  layout?: "box" | "bar";
  className?: string;
}

/**
 * The two arrows and the balance between them. The page changes at once and
 * the server confirms: if it refuses, the numbers go back and it says why.
 */
export function VoteControl({
  projectId,
  projectName,
  score,
  vote,
  own = false,
  layout = "box",
  className,
}: VoteControlProps) {
  const router = useRouter();
  const [state, setState] = useState({ score, vote });
  // The page can come back with newer numbers (after signing in, or when a
  // kept page is shown again): what the server says replaces what is on screen.
  const [seen, setSeen] = useState({ score, vote });
  if (seen.score !== score || seen.vote !== vote) {
    setSeen({ score, vote });
    setState({ score, vote });
  }
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const click = (clicked: VoteValue) => {
    const before = state;
    const next = nextVote(before.vote, clicked);
    setError(undefined);
    setState({ vote: next, score: scoreAfter(before.score, before.vote, next) });
    startTransition(async () => {
      const result = await castVote({ projectId, value: next });
      if (result.ok) {
        setState({ score: result.score, vote: result.vote });
      } else if ("goTo" in result) {
        setState(before);
        router.push(result.goTo);
      } else {
        setState(before);
        setError(result.error);
      }
    });
  };

  const bar = layout === "bar";
  const arrow = (value: VoteValue) => {
    const up = value === 1;
    const active = state.vote === value;
    return (
      <button
        type="button"
        disabled={own || pending}
        aria-pressed={active}
        aria-label={`${up ? "Votar a favor de" : "Votar contra"} ${projectName}`}
        title={own ? "Não pode votar num projecto seu" : up ? "Votar a favor" : "Votar contra"}
        onClick={() => {
          click(value);
        }}
        className={cn(
          "flex items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
          bar ? "size-11" : "h-7 w-11",
          own && "opacity-40",
          active
            ? up
              ? "bg-lime text-navy"
              : "bg-coral text-navy"
            : "text-muted-foreground enabled:hover:bg-muted enabled:hover:text-foreground",
        )}
      >
        <HugeiconsIcon
          icon={up ? ArrowUp01Icon : ArrowDown01Icon}
          strokeWidth={2.5}
          className={bar ? "size-6" : "size-5"}
          aria-hidden="true"
        />
      </button>
    );
  };

  return (
    <div className={cn("relative z-10 flex flex-col items-center gap-1", className)}>
      <div
        role="group"
        aria-label={`Votos em ${projectName}`}
        className={cn(
          "flex items-center rounded-xl border bg-background p-0.5",
          bar ? "w-full justify-between gap-2 p-1" : "flex-col",
        )}
      >
        {arrow(1)}
        <span
          className={cn(
            "font-heading font-extrabold tabular-nums",
            bar ? "text-2xl" : "min-w-11 px-1 text-center text-sm leading-5",
          )}
        >
          <span className="sr-only">Saldo de votos: </span>
          {formatScore(state.score)}
        </span>
        {arrow(-1)}
      </div>
      <p
        role="alert"
        className={cn("text-xs text-destructive empty:hidden", bar ? "" : "max-w-28 text-center")}
      >
        {error}
      </p>
    </div>
  );
}
