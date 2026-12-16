import { z } from "zod";

/** A vote as stored: for (1) or against (-1). */
export type VoteValue = 1 | -1;
/** What someone holds on a project: a vote, or none (0). */
export type VoteState = VoteValue | 0;

export const voteSchema = z.object({
  projectId: z.string().min(1).max(40),
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

/** Clicking the arrow already lit takes the vote back; the other arrow changes it. */
export function nextVote(current: VoteState, clicked: VoteValue): VoteState {
  return current === clicked ? 0 : clicked;
}

/** The balance after someone's vote goes from one state to another. */
export function scoreAfter(score: number, from: VoteState, to: VoteState): number {
  return score - from + to;
}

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

/** "12", "1,2 mil": a balance short enough for a small box. */
export function formatScore(score: number): string {
  return Math.abs(score) < 1000
    ? String(score)
    : new Intl.NumberFormat("pt-PT", { notation: "compact", maximumFractionDigits: 1 }).format(
        score,
      );
}
