import { describe, expect, it } from "vitest";

import { badgeDefinitions, badgeKeyValues, foundingBadgeFor } from "@/lib/badges";

describe("foundingBadgeFor", () => {
  it.each([
    [1, null],
    [2, "founding-gold"],
    [10, "founding-gold"],
    [11, "founding-silver"],
    [50, "founding-silver"],
    [51, "founding-stone"],
    [100, "founding-stone"],
    [101, null],
    [0, null],
  ])("gives member #%i %s", (membershipNumber, expected) => {
    expect(foundingBadgeFor(membershipNumber)).toBe(expected);
  });
});

describe("badgeDefinitions", () => {
  it("lists every badge once, in display order", () => {
    expect(badgeDefinitions.map((badge) => badge.key).sort()).toEqual([...badgeKeyValues].sort());
    const orders = badgeDefinitions.map((badge) => badge.sortOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});
