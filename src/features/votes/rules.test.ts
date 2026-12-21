import { describe, expect, it } from "vitest";

import {
  formatPending,
  formatScore,
  nextVote,
  parsePending,
  scoreAfter,
  tally,
  voteRefusal,
  voteSchema,
} from "@/features/votes/rules";

describe("nextVote", () => {
  it("adds support and withdraws it when selected again", () => {
    expect(nextVote(0)).toBe(1);
    expect(nextVote(1)).toBe(0);
  });
});

describe("scoreAfter", () => {
  it("moves the support total by one", () => {
    expect(scoreAfter(5, 0, 1)).toBe(6);
    expect(scoreAfter(5, 1, 0)).toBe(4);
  });
});

describe("tally", () => {
  it("counts supports and ignores invalid votes and legacy downvotes", () => {
    expect(
      tally([
        { value: 1, valid: true },
        { value: 1, valid: true },
        { value: -1, valid: true },
        { value: 1, valid: false },
        { value: -1, valid: false },
      ]),
    ).toEqual({ upvotes: 2, downvotes: 0, score: 2 });
  });

  it("is zero for no votes", () => {
    expect(tally([])).toEqual({ upvotes: 0, downvotes: 0, score: 0 });
  });
});

describe("voteRefusal", () => {
  const project = { status: "published", ownerId: "owner", creditedIds: ["maker"] };

  it("lets anyone else vote on a published project", () => {
    expect(voteRefusal(project, "someone")).toBeUndefined();
  });

  it("refuses the owner and the credited creators", () => {
    expect(voteRefusal(project, "owner")).toMatch(/projecto seu/);
    expect(voteRefusal(project, "maker")).toMatch(/projecto seu/);
  });

  it("refuses a project that is missing or not published", () => {
    expect(voteRefusal(null, "someone")).toMatch(/publicado/);
    expect(voteRefusal({ ...project, status: "draft" }, "someone")).toMatch(/publicado/);
    expect(voteRefusal({ ...project, status: "in-review" }, "someone")).toMatch(/publicado/);
  });
});

describe("voteSchema", () => {
  it("accepts only 1 and 0", () => {
    expect(voteSchema.safeParse({ projectId: "p", value: 1 }).success).toBe(true);
    expect(voteSchema.safeParse({ projectId: "p", value: 0 }).success).toBe(true);
    expect(voteSchema.safeParse({ projectId: "p", value: -1 }).success).toBe(false);
    expect(voteSchema.safeParse({ projectId: "p", value: 5 }).success).toBe(false);
    expect(voteSchema.safeParse({ projectId: "p", value: "1" }).success).toBe(false);
    expect(voteSchema.safeParse({ projectId: "", value: 1 }).success).toBe(false);
  });
});

describe("pending vote", () => {
  it("is read back as it was written", () => {
    expect(parsePending(formatPending("abc123", 1))).toEqual({ projectId: "abc123", value: 1 });
  });

  it.each([undefined, "", "abc", "abc:", "abc:9", "abc:-1", "abc:0", ":1", `${"a".repeat(60)}:1`])(
    "ignores %j",
    (raw) => {
      expect(parsePending(raw)).toBeNull();
    },
  );
});

describe("formatScore", () => {
  it("keeps small counts whole and shortens large ones", () => {
    expect(formatScore(0)).toBe("0");
    expect(formatScore(999)).toBe("999");
    expect(formatScore(1200)).toMatch(/^1,2\smil$/);
  });
});
