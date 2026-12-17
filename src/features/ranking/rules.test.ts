import { describe, expect, it } from "vitest";

import { milestonesReached, placeLabel, rank, weeklyBadgeAt } from "@/features/ranking/rules";

const day = (n: number) => new Date(Date.UTC(2026, 11, n));
const project = (id: string, score: number, upvotes: number, published: number) => ({
  id,
  score,
  upvotes,
  publishedAt: day(published),
});

describe("rank", () => {
  it("orders by the balance of votes", () => {
    const order = rank([project("a", 2, 2, 14), project("b", 9, 9, 15), project("c", 5, 6, 16)]);
    expect(order.map((entry) => `${entry.rank}:${entry.id}`)).toEqual(["1:b", "2:c", "3:a"]);
  });

  it("breaks a tie by votes in favour, then by who was published first", () => {
    const order = rank([
      project("late", 4, 4, 18),
      project("early", 4, 4, 15),
      project("loved", 4, 7, 19),
    ]);
    expect(order.map((entry) => entry.id)).toEqual(["loved", "early", "late"]);
  });

  it("gives every project its own place, whatever the order they arrive in", () => {
    const a = project("a", 1, 1, 14);
    const b = project("b", 1, 1, 14);
    expect(rank([b, a]).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(rank([a, b]).map((entry) => entry.rank)).toEqual([1, 2]);
  });

  it("leaves the list it was given untouched", () => {
    const list = [project("a", 1, 1, 14), project("b", 5, 5, 14)];
    rank(list);
    expect(list.map((entry) => entry.id)).toEqual(["a", "b"]);
  });
});

describe("weeklyBadgeAt", () => {
  it("gives the first ten places a badge", () => {
    expect(weeklyBadgeAt(1, 12)).toBe("weekly-top-1");
    expect(weeklyBadgeAt(3, 12)).toBe("weekly-top-3");
    expect(weeklyBadgeAt(10, 12)).toBe("weekly-top-10");
    expect(weeklyBadgeAt(11, 12)).toBeNull();
  });

  it("crowns nobody with fewer than five votes in favour", () => {
    expect(weeklyBadgeAt(1, 4)).toBeNull();
    expect(weeklyBadgeAt(1, 5)).toBe("weekly-top-1");
  });
});

describe("milestonesReached", () => {
  it("gives each mark once", () => {
    expect(milestonesReached(9, [])).toEqual([]);
    expect(milestonesReached(10, [])).toEqual(["upvotes-10"]);
    expect(milestonesReached(10, ["upvotes-10"])).toEqual([]);
  });

  it("catches up on every mark passed at once", () => {
    expect(milestonesReached(120, ["upvotes-10"])).toEqual(["upvotes-50", "upvotes-100"]);
  });
});

describe("placeLabel", () => {
  it("writes a place the Portuguese way", () => {
    expect(placeLabel(1)).toBe("1.º");
    expect(placeLabel(10)).toBe("10.º");
  });
});
