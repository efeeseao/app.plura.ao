"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { VoteButton } from "@/components/vote-button/vote-button";
import { useTranslations } from "@/features/i18n/use-translations";
import { castVote } from "@/features/votes/actions";
import { nextVote, scoreAfter, type VoteState } from "@/features/votes/score";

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

  return (
    <VoteButton
      title={projectName}
      count={state.score}
      active={state.vote === 1}
      unavailable={own ? t("Não pode votar num projecto seu") : undefined}
      wide={layout === "bar"}
      pending={pending}
      className={className}
      onClick={click}
    />
  );
}
