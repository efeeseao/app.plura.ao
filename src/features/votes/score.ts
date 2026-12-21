// What the vote buttons need in the browser, kept apart from the validation
// in rules.ts so that a page with a vote button does not download it.

/** A support as stored (1). */
export type VoteValue = 1;
/** What someone holds on a project: a vote, or none (0). */
export type VoteState = VoteValue | 0;

/** Clicking again withdraws the support. */
export function nextVote(current: VoteState): VoteState {
  return current === 1 ? 0 : 1;
}

/** The total after someone adds or removes support. */
export function scoreAfter(score: number, from: VoteState, to: VoteState): number {
  return score - from + to;
}

/** "12", "1,2 mil": a count short enough for a small button. */
export function formatScore(score: number, locale = "pt-PT"): string {
  return score < 1000
    ? String(score)
    : new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(
        score,
      );
}
