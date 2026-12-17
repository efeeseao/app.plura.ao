import { z } from "zod";

import type { VoteValue } from "@/features/votes/score";

export {
  formatScore,
  nextVote,
  scoreAfter,
  type VoteState,
  type VoteValue,
} from "@/features/votes/score";

export const voteSchema = z.object({
  projectId: z.string().min(1).max(40),
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

/** The totals of a set of votes. Votes marked invalid are left out. */
export function tally(votes: { value: number; valid: boolean }[]) {
  const counted = votes.filter((vote) => vote.valid);
  const upvotes = counted.filter((vote) => vote.value > 0).length;
  const downvotes = counted.filter((vote) => vote.value < 0).length;
  return { upvotes, downvotes, score: upvotes - downvotes };
}

/** Why someone may not vote on a project, or nothing when they may. */
export function voteRefusal(
  project: { status: string; ownerId: string; creditedIds: string[] } | null,
  userId: string,
): string | undefined {
  if (project?.status !== "published") {
    return "Este projecto não está publicado.";
  }
  if (project.ownerId === userId || project.creditedIds.includes(userId)) {
    return "Não pode votar num projecto seu.";
  }
  return undefined;
}

export const PENDING_VOTE_COOKIE = "plura-voto-pendente";
/** Long enough to sign in, short enough that a forgotten click does not vote days later. */
export const PENDING_VOTE_SECONDS = 15 * 60;

/** A vote waiting for its author to sign in, as written in the cookie. */
export function formatPending(projectId: string, value: VoteValue): string {
  return `${projectId}:${value}`;
}

/** Reads a waiting vote back. The cookie comes from the browser, so it is checked like any input. */
export function parsePending(raw: string | undefined) {
  const [projectId, value] = (raw ?? "").split(":");
  const parsed = voteSchema.safeParse({ projectId, value: Number(value) });
  return parsed.success && parsed.data.value !== 0
    ? { projectId: parsed.data.projectId, value: parsed.data.value }
    : null;
}
