"use client";

import { ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { formatLocale } from "@/features/i18n/locale";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import { castVote } from "@/features/votes/actions";
import { formatScore, nextVote, scoreAfter, type VoteState } from "@/features/votes/score";
import { cn } from "@/lib/utils";

interface VoteControlProps {
  projectId: string;
  projectName: string;
  score: number;
  vote: VoteState;
  /** The viewer's own project: show its support count. */
  own?: boolean;
  /** `box` stands beside a project in a list; `bar` is the wide one on a project's page. */
  layout?: "box" | "bar";
  className?: string;
}

/**
 * The support action and its total. The page changes at once and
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
  const t = useTranslations();
  const locale = useLocale();

  const router = useRouter();
  const [state, setState] = useState({ score, vote });
  // The page can come back with newer numbers (after signing in, or when a
  // kept page is shown again): what the server says replaces what is on screen.
  const [seen, setSeen] = useState({ score, vote });
  if (seen.score !== score || seen.vote !== vote) {
    setSeen({ score, vote });
    setState({ score, vote });
  }
  const [pending, startTransition] = useTransition();

  const click = () => {
    const before = state;
    const next = nextVote(before.vote);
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
        toast.error(t(result.error));
      }
    });
  };

  const bar = layout === "bar";
  const active = state.vote === 1;
  const action = active ? t("Retirar apoio") : t("Apoiar");
  const count = state.score === 1 ? t("1 apoio") : t`${state.score} apoios`;

  return (
    <button
      type="button"
      disabled={own || pending}
      aria-pressed={active}
      aria-label={
        own
          ? t`${projectName}: ${count}`
          : active
            ? t`Retirar apoio a ${projectName}: ${count}`
            : t`Apoiar ${projectName}: ${count}`
      }
      title={own ? t("Não pode votar num projecto seu") : action}
      onClick={click}
      className={cn(
        "relative z-10 inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default",
        bar && "w-full justify-between px-3 py-2",
        active ? "border-lime bg-lime text-navy" : "bg-background enabled:hover:bg-muted",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        <HugeiconsIcon icon={ArrowUp01Icon} className="size-4" strokeWidth={2.5} aria-hidden />
        {bar && (own ? t("Apoios") : action)}
      </span>
      <span className="tabular-nums">{formatScore(state.score, formatLocale(locale))}</span>
    </button>
  );
}
