import { describe, expect, it } from "vitest";

import {
  projectBadgeKeyValues,
  sampleProjectBadgeAward,
  weeklyBadgeFor,
} from "@/lib/project-badges";

describe("weeklyBadgeFor", () => {
  it.each([
    [0, null],
    [1, "weekly-top-1"],
    [2, "weekly-top-3"],
    [3, "weekly-top-3"],
    [4, "weekly-top-10"],
    [10, "weekly-top-10"],
    [11, null],
  ])("gives place %i %s", (rank, expected) => {
    expect(weeklyBadgeFor(rank)).toBe(expected);
  });
});

describe("sampleProjectBadgeAward", () => {
  it("gives weekly plaques a week and the monthly plaque a month", () => {
    expect(sampleProjectBadgeAward("weekly-top-1").period).toMatch(/^\d{4}-W\d{2}$/);
    expect(sampleProjectBadgeAward("project-of-month").period).toMatch(/^\d{4}-\d{2}$/);
    expect(sampleProjectBadgeAward("staff-pick").period).toBeNull();
  });

  it("builds an award for every plaque", () => {
    for (const key of projectBadgeKeyValues) {
      expect(sampleProjectBadgeAward(key).key).toBe(key);
    }
  });
});
