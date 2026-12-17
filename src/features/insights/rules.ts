/**
 * The arithmetic behind the team's numbers: what the directory is doing, not
 * who is doing it. Nothing here reads the database or the clock.
 */

/** The spans the page offers, in days. */
export const insightPeriods = [7, 30, 90] as const;

export type InsightPeriod = (typeof insightPeriods)[number];

export const DEFAULT_PERIOD: InsightPeriod = 30;

/** The span asked for in the address, or the usual one. */
export function periodOf(value: string | string[] | undefined): InsightPeriod {
  const number = Number(Array.isArray(value) ? value[0] : value);
  return insightPeriods.find((period) => period === number) ?? DEFAULT_PERIOD;
}

const DAY = 24 * 60 * 60 * 1000;

/** The span that ends now and the one of the same length just before it, to compare. */
export function windowsOf(now: Date, days: number): { from: Date; before: Date } {
  return {
    from: new Date(now.getTime() - days * DAY),
    before: new Date(now.getTime() - 2 * days * DAY),
  };
}

/** A part of a whole as a whole number of percent. Null when there is no whole to speak of. */
export function share(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

/** How a number moved since the span before: "+3", "-2" or "igual". Null when both are nothing. */
export function changeLabel(now: number, before: number): string | null {
  if (now === 0 && before === 0) {
    return null;
  }
  const delta = now - before;
  return delta === 0
    ? "igual"
    : `${delta > 0 ? "+" : "-"}${Math.abs(delta).toLocaleString("pt-PT")}`;
}

export interface FunnelStep {
  label: string;
  count: number;
  /** Share of the people who took the first step. */
  ofFirst: number | null;
  /** Share of the people who took the step before. Null on the first. */
  ofPrevious: number | null;
}

/** Each step of a funnel beside the first one and the one before it. */
export function funnelOf(steps: readonly { label: string; count: number }[]): FunnelStep[] {
  const first = steps[0]?.count ?? 0;
  return steps.map((step, index) => {
    const previous = steps[index - 1];
    return {
      ...step,
      ofFirst: share(step.count, first),
      ofPrevious: previous ? share(step.count, previous.count) : null,
    };
  });
}

/**
 * The step where most people are lost, counted in people and not in percent:
 * the place where fixing something brings the most back. Null when nobody is lost.
 */
export function biggestDrop(
  steps: readonly { label: string; count: number }[],
): { from: string; to: string; lost: number } | null {
  let worst: { from: string; to: string; lost: number } | null = null;
  steps.forEach((step, index) => {
    const previous = steps[index - 1];
    if (!previous) {
      return;
    }
    const lost = previous.count - step.count;
    if (lost > 0 && lost > (worst?.lost ?? 0)) {
      worst = { from: previous.label, to: step.label, lost };
    }
  });
  return worst;
}

/** The middle value: half took less, half took more. Null for an empty list. */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}

/** A length of time as a person says it: "40 min", "5 h", "3 dias". */
export function durationLabel(milliseconds: number): string {
  const minutes = Math.max(0, milliseconds) / 60_000;
  if (minutes < 1) {
    return "menos de 1 min";
  }
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  const hours = minutes / 60;
  if (hours < 48) {
    return `${Math.round(hours)} h`;
  }
  const days = Math.round(hours / 24);
  return `${days} dias`;
}

/**
 * How long each decision took, from when the project was sent. A project sent
 * again after the decision has a later sending date than the decision: that
 * round can no longer be measured and is left out, not guessed.
 */
export function reviewTimes(
  decisions: readonly { projectId: string; at: Date }[],
  sentAt: ReadonlyMap<string, Date | null>,
): number[] {
  return decisions.flatMap((decision) => {
    const sent = sentAt.get(decision.projectId);
    const took = sent ? decision.at.getTime() - sent.getTime() : -1;
    return took >= 0 ? [took] : [];
  });
}
