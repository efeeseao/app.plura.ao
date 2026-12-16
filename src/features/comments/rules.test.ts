import { describe, expect, it } from "vitest";

import {
  canChange,
  canReact,
  editCommentSchema,
  excerpt,
  isReadable,
  MAX_COMMENT_LENGTH,
  newCommentSchema,
  recipientsOf,
  replyRefusal,
  reportSchema,
  tidyBody,
} from "@/features/comments/rules";

const comment = {
  authorId: "ana",
  parentId: null,
  projectId: "p1",
  status: "visible",
  deletedAt: null,
};

describe("tidyBody", () => {
  it("trims, and keeps at most one empty line between paragraphs", () => {
    expect(tidyBody("  Olá  \r\n\r\n\r\n\r\nGostei muito.   \n")).toBe("Olá\n\nGostei muito.");
  });
});

describe("newCommentSchema", () => {
  it("accepts a comment and a reply", () => {
    expect(newCommentSchema.parse({ projectId: "p1", body: " Boa ideia! " })).toEqual({
      projectId: "p1",
      body: "Boa ideia!",
    });
    expect(
      newCommentSchema.safeParse({ projectId: "p1", parentId: "c1", body: "Sim" }).success,
    ).toBe(true);
  });

  it("refuses an empty comment, even one made of spaces and line breaks", () => {
    expect(newCommentSchema.safeParse({ projectId: "p1", body: "" }).success).toBe(false);
    expect(newCommentSchema.safeParse({ projectId: "p1", body: " \n \n " }).success).toBe(false);
  });

  it("refuses a comment that is too long", () => {
    const long = "a".repeat(MAX_COMMENT_LENGTH + 1);
    expect(newCommentSchema.safeParse({ projectId: "p1", body: long }).success).toBe(false);
    expect(
      newCommentSchema.safeParse({ projectId: "p1", body: "a".repeat(MAX_COMMENT_LENGTH) }).success,
    ).toBe(true);
  });

  it("accepts what it produced, since the server parses again what the browser sends", () => {
    const once = newCommentSchema.parse({ projectId: "p1", body: "  Um\n\n\n\ndois  " });
    expect(newCommentSchema.parse(once)).toEqual(once);
    const edit = editCommentSchema.parse({ commentId: "c1", body: " texto " });
    expect(editCommentSchema.parse(edit)).toEqual(edit);
  });
});

describe("reportSchema", () => {
  it("accepts only the reasons offered", () => {
    expect(reportSchema.safeParse({ commentId: "c1", reason: "spam" }).success).toBe(true);
    expect(reportSchema.safeParse({ commentId: "c1", reason: "porque sim" }).success).toBe(false);
  });
});

describe("isReadable", () => {
  it("is false for a hidden or a deleted comment", () => {
    expect(isReadable(comment)).toBe(true);
    expect(isReadable({ ...comment, status: "hidden" })).toBe(false);
    expect(isReadable({ ...comment, deletedAt: new Date() })).toBe(false);
  });
});

describe("replyRefusal", () => {
  it("allows a reply to a comment of the same project", () => {
    expect(replyRefusal(comment, "p1")).toBeUndefined();
  });

  it("refuses a reply to a reply: one level only", () => {
    expect(replyRefusal({ ...comment, parentId: "c0" }, "p1")).toMatch(/não a uma resposta/);
  });

  it("refuses a missing, hidden or deleted comment, and one from another project", () => {
    expect(replyRefusal(null, "p1")).toMatch(/já não está disponível/);
    expect(replyRefusal({ ...comment, status: "hidden" }, "p1")).toMatch(/já não está/);
    expect(replyRefusal({ ...comment, deletedAt: new Date() }, "p1")).toMatch(/já não está/);
    expect(replyRefusal(comment, "p2")).toMatch(/já não está/);
  });
});

describe("canChange and canReact", () => {
  it("lets only the author change a comment", () => {
    expect(canChange(comment, "ana")).toBe(true);
    expect(canChange(comment, "rui")).toBe(false);
    expect(canChange(null, "ana")).toBe(false);
    expect(canChange({ ...comment, status: "hidden" }, "ana")).toBe(false);
    expect(canChange({ ...comment, authorId: null }, "ana")).toBe(false);
  });

  it("lets anyone but the author vote for it or report it", () => {
    expect(canReact(comment, "rui")).toBe(true);
    expect(canReact(comment, "ana")).toBe(false);
    expect(canReact({ ...comment, deletedAt: new Date() }, "rui")).toBe(false);
    expect(canReact(null, "rui")).toBe(false);
  });
});

describe("excerpt", () => {
  it("flattens line breaks and cuts long text", () => {
    expect(excerpt("Um\n\ndois")).toBe("Um dois");
    expect(excerpt("a".repeat(300), 50)).toHaveLength(50);
    expect(excerpt("a".repeat(300), 50).endsWith("…")).toBe(true);
  });
});

describe("recipientsOf", () => {
  it("tells the owner about a comment on their project", () => {
    expect(recipientsOf({ authorId: "rui", ownerId: "ana", parentAuthorId: null })).toEqual([
      { userId: "ana", kind: "comment" },
    ]);
  });

  it("tells nobody when the owner comments on their own project", () => {
    expect(recipientsOf({ authorId: "ana", ownerId: "ana", parentAuthorId: null })).toEqual([]);
  });

  it("tells the author of a comment about a reply, and the owner about the comment", () => {
    expect(recipientsOf({ authorId: "rui", ownerId: "ana", parentAuthorId: "eva" })).toEqual([
      { userId: "eva", kind: "reply" },
      { userId: "ana", kind: "comment" },
    ]);
  });

  it("tells an owner once when the reply is to their own comment", () => {
    expect(recipientsOf({ authorId: "rui", ownerId: "ana", parentAuthorId: "ana" })).toEqual([
      { userId: "ana", kind: "reply" },
    ]);
  });

  it("does not tell someone about their own reply to themselves", () => {
    expect(recipientsOf({ authorId: "rui", ownerId: "ana", parentAuthorId: "rui" })).toEqual([
      { userId: "ana", kind: "comment" },
    ]);
  });

  it("skips the author of a comment whose account is gone", () => {
    expect(recipientsOf({ authorId: "ana", ownerId: "ana", parentAuthorId: null })).toEqual([]);
  });
});
