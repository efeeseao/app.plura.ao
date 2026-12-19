import { describe, expect, it } from "vitest";

import {
  badgeDefinitions,
  badgeKeyValues,
  foundingBadgeFor,
  heldBadges,
  isBadgeChoice,
  isProfileVerified,
  manualBadges,
  NO_BADGE,
  profileVerification,
  shownBadge,
  shownBadgeOf,
} from "@/lib/badges";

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

describe("shownBadge", () => {
  it("shows the highest badge held when nothing was chosen", () => {
    expect(shownBadge(["founding-stone", "maintainer"], null)).toBe("maintainer");
    expect(shownBadge(["founding-gold", "founder"], undefined)).toBe("founder");
  });
  it("shows the chosen one while it is still held", () => {
    expect(shownBadge(["founder", "founding-gold"], "founding-gold")).toBe("founding-gold");
  });
  it("falls back to the highest when the chosen one was taken away", () => {
    expect(shownBadge(["founding-gold"], "maintainer")).toBe("founding-gold");
  });
  it("shows none when the person chose none, or holds none", () => {
    expect(shownBadge(["founder"], NO_BADGE)).toBeNull();
    expect(shownBadge([], null)).toBeNull();
    expect(shownBadge([], "founder")).toBeNull();
  });
  it("ignores keys the catalogue does not know", () => {
    expect(shownBadge(["invented"], "invented")).toBeNull();
    expect(heldBadges(["invented", "founding-stone", "founder"])).toEqual([
      "founder",
      "founding-stone",
    ]);
  });
  it("reads a person as the database gives them", () => {
    expect(
      shownBadgeOf({ badges: [{ badgeKey: "founding-silver" }], profile: { shownBadge: null } }),
    ).toBe("founding-silver");
    expect(shownBadgeOf({ badges: [{ badgeKey: "founder" }], profile: null })).toBe("founder");
    expect(
      shownBadgeOf({ badges: [{ badgeKey: "founder" }], profile: { shownBadge: NO_BADGE } }),
    ).toBeNull();
  });
});

describe("manualBadges and isBadgeChoice", () => {
  it("lists only what the team gives", () => {
    expect(manualBadges.map((badge) => badge.key)).toEqual(["founder", "maintainer"]);
  });
  it("accepts a badge or none, and nothing else", () => {
    expect(isBadgeChoice("founder")).toBe(true);
    expect(isBadgeChoice(NO_BADGE)).toBe(true);
    expect(isBadgeChoice("other")).toBe(false);
    expect(isBadgeChoice(null)).toBe(false);
  });
});

describe("profile verification", () => {
  it("recognises the staff grant independently of the medal a member displays", () => {
    const badges = [{ badgeKey: "founder" }, { badgeKey: profileVerification.key }];
    expect(isProfileVerified(badges)).toBe(true);
    expect(isProfileVerified([{ badgeKey: "founder" }])).toBe(false);
    expect(shownBadgeOf({ badges, profile: { shownBadge: NO_BADGE } })).toBeNull();
    expect(isBadgeChoice(profileVerification.key)).toBe(false);
    expect(heldBadges(badges.map(({ badgeKey }) => badgeKey))).toEqual(["founder"]);
  });
});
