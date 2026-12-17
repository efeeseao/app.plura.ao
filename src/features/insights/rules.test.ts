import { describe, expect, it } from "vitest";

import {
  biggestDrop,
  changeLabel,
  durationLabel,
  funnelOf,
  median,
  periodOf,
  reviewTimes,
  share,
  windowsOf,
} from "@/features/insights/rules";

describe("periodOf", () => {
  it("reads the spans offered and falls back to 30 days", () => {
    expect(periodOf("7")).toBe(7);
    expect(periodOf(["90", "7"])).toBe(90);
    expect(periodOf("12")).toBe(30);
    expect(periodOf(undefined)).toBe(30);
    expect(periodOf("abc")).toBe(30);
  });
});

describe("windowsOf", () => {
  it("gives the span and the one before it", () => {
    const now = new Date("2026-12-31T12:00:00Z");
    const { from, before } = windowsOf(now, 30);
    expect(from.toISOString()).toBe("2026-12-01T12:00:00.000Z");
    expect(before.toISOString()).toBe("2026-11-01T12:00:00.000Z");
  });
});

describe("share and changeLabel", () => {
  it("rounds to whole percent and refuses an empty whole", () => {
    expect(share(1, 3)).toBe(33);
    expect(share(3, 3)).toBe(100);
    expect(share(0, 5)).toBe(0);
    expect(share(2, 0)).toBeNull();
  });
  it("says how a number moved", () => {
    expect(changeLabel(8, 5)).toBe("+3");
    expect(changeLabel(2, 5)).toBe("-3");
    expect(changeLabel(4, 4)).toBe("igual");
    expect(changeLabel(0, 0)).toBeNull();
  });
});

describe("funnelOf and biggestDrop", () => {
  const steps = [
    { label: "a", count: 100 },
    { label: "b", count: 60 },
    { label: "c", count: 15 },
    { label: "d", count: 12 },
  ];
  it("places each step beside the first and the one before", () => {
    const funnel = funnelOf(steps);
    expect(funnel.map((step) => step.ofFirst)).toEqual([100, 60, 15, 12]);
    expect(funnel.map((step) => step.ofPrevious)).toEqual([null, 60, 25, 80]);
  });
  it("finds where most people are lost, in people", () => {
    expect(biggestDrop(steps)).toEqual({ from: "b", to: "c", lost: 45 });
  });
  it("handles a funnel nobody entered, or nobody left", () => {
    expect(
      funnelOf([
        { label: "a", count: 0 },
        { label: "b", count: 0 },
      ])[1]?.ofPrevious,
    ).toBeNull();
    expect(
      biggestDrop([
        { label: "a", count: 3 },
        { label: "b", count: 3 },
      ]),
    ).toBeNull();
    expect(biggestDrop([])).toBeNull();
  });
});

describe("median", () => {
  it("gives the middle value", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([7])).toBe(7);
    expect(median([])).toBeNull();
  });
});

describe("durationLabel", () => {
  it("speaks in minutes, hours or days", () => {
    expect(durationLabel(20_000)).toBe("menos de 1 min");
    expect(durationLabel(40 * 60_000)).toBe("40 min");
    expect(durationLabel(5 * 3_600_000)).toBe("5 h");
    expect(durationLabel(47 * 3_600_000)).toBe("47 h");
    expect(durationLabel(72 * 3_600_000)).toBe("3 dias");
    expect(durationLabel(-5)).toBe("menos de 1 min");
  });
});

describe("reviewTimes", () => {
  it("measures from sending to decision and leaves out what cannot be measured", () => {
    const sent = new Map<string, Date | null>([
      ["a", new Date("2026-12-01T10:00:00Z")],
      ["b", new Date("2026-12-05T10:00:00Z")],
      ["c", null],
    ]);
    const times = reviewTimes(
      [
        { projectId: "a", at: new Date("2026-12-01T12:00:00Z") },
        // Sent again after this decision: the round is gone.
        { projectId: "b", at: new Date("2026-12-03T10:00:00Z") },
        { projectId: "c", at: new Date("2026-12-03T10:00:00Z") },
        { projectId: "gone", at: new Date("2026-12-03T10:00:00Z") },
      ],
      sent,
    );
    expect(times).toEqual([2 * 3_600_000]);
  });
});
