import {
  type ProjectBadgeKey,
  upvoteMilestones,
  WEEKLY_BADGE_MIN_UPVOTES,
  weeklyBadgeFor,
} from "@/lib/project-badges";

/** How many places a closed week keeps. */
export const RANKING_SIZE = 20;

export interface Candidate {
  id: string;
  score: number;
  upvotes: number;
  publishedAt: Date;
}

/**
 * The order of a week: the balance of votes first; between equals, the one
 * with more votes in favour; then the one published first. The id settles
 * what is left, so the same projects always come out in the same order.
 */
export function compareCandidates(a: Candidate, b: Candidate): number {
  return (
    b.score - a.score ||
    b.upvotes - a.upvotes ||
    a.publishedAt.getTime() - b.publishedAt.getTime() ||
    a.id.localeCompare(b.id)
  );
}

/** The candidates in order, each with its place. No two share one. */
export function rank<T extends Candidate>(candidates: T[]): (T & { rank: number })[] {
  return [...candidates]
    .sort(compareCandidates)
    .map((candidate, index) => ({ ...candidate, rank: index + 1 }));
}

/**
 * The badge a place earns at the close, if any. A week that hardly anyone
 * voted in crowns nobody: it takes a minimum of votes in favour.
 */
export function weeklyBadgeAt(place: number, upvotes: number): ProjectBadgeKey | null {
  return upvotes >= WEEKLY_BADGE_MIN_UPVOTES ? weeklyBadgeFor(place) : null;
}

/** The support badges a project has reached and does not hold yet. */
export function milestonesReached(upvotes: number, held: readonly string[]): ProjectBadgeKey[] {
  return upvoteMilestones
    .filter((milestone) => upvotes >= milestone.threshold && !held.includes(milestone.key))
    .map((milestone) => milestone.key);
}

/** "1.º", "2.º": a place as it is written. */
export function placeLabel(place: number, locale = "pt"): string {
  if (locale === "en") {
    const ordinal = new Intl.PluralRules("en", { type: "ordinal" }).select(place);
    const suffix = { one: "st", two: "nd", few: "rd" };
    return `${place}${ordinal === "one" || ordinal === "two" || ordinal === "few" ? suffix[ordinal] : "th"}`;
  }
  return `${place}.º`;
}
