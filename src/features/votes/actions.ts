"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";

import { limitReached } from "@/features/auth/limiter";
import {
  formatPending,
  PENDING_VOTE_COOKIE,
  PENDING_VOTE_SECONDS,
  voteSchema,
  type VoteState,
} from "@/features/votes/rules";
import { applyVote } from "@/features/votes/store";
import { getCurrentUser } from "@/lib/session";

export type CastVoteResult =
  | { ok: true; score: number; vote: VoteState }
  | { ok: false; error: string }
  /** The person has to sign in, or finish signing up, before the vote counts. */
  | { ok: false; goTo: string };

/** Adds support to a project, or takes it back (value 0). */
export async function castVote(input: unknown): Promise<CastVoteResult> {
  const parsed = voteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Não foi possível registar o voto." };
  }
  const { projectId, value } = parsed.data;

  const user = await getCurrentUser();
  if (!user?.onboarded) {
    // Keep the click: once the person is in, the vote is recorded for them.
    if (value !== 0) {
      (await cookies()).set(PENDING_VOTE_COOKIE, formatPending(projectId, value), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: PENDING_VOTE_SECONDS,
        path: "/",
      });
    }
    return { ok: false, goTo: user ? "/boas-vindas" : "/entrar" };
  }

  const limited = await limitReached("project-vote", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  try {
    const result = await applyVote(user.id, projectId, value);
    if (result.ok) {
      refresh();
    }
    return result;
  } catch (error) {
    console.error("Could not record the vote", error);
    return { ok: false, error: "Não foi possível registar o voto. Tente outra vez." };
  }
}
