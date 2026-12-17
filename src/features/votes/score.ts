// What the vote buttons need in the browser, kept apart from the validation
// in rules.ts so that a page with a vote button does not download it.

/** A vote as stored: for (1) or against (-1). */
export type VoteValue = 1 | -1;
/** What someone holds on a project: a vote, or none (0). */
export type VoteState = VoteValue | 0;

/** Clicking the arrow already lit takes the vote back; the other arrow changes it. */
export function nextVote(current: VoteState, clicked: VoteValue): VoteState {
  return current === clicked ? 0 : clicked;
}

/** The balance after someone's vote goes from one state to another. */
export function scoreAfter(score: number, from: VoteState, to: VoteState): number {
  return score - from + to;
}

/** "12", "1,2 mil": a balance short enough for a small box. */
export function formatScore(score: number): string {
  return Math.abs(score) < 1000
    ? String(score)
    : new Intl.NumberFormat("pt-PT", { notation: "compact", maximumFractionDigits: 1 }).format(
        score,
      );
}
