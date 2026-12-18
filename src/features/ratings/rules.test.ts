import { describe, expect, it } from "vitest";

import { MAX_RATING_COMMENT_LENGTH, ratingRefusal, ratingSchema } from "@/features/ratings/rules";

describe("ratingSchema", () => {
  it.each([1, 2, 3, 4, 5, null])("accepts %s as a rating or withdrawal", (stars) => {
    expect(ratingSchema.safeParse({ projectId: "project", stars }).success).toBe(true);
  });

  it.each([0, 6, -1, 2.5, "5", undefined])("rejects invalid rating %s", (stars) => {
    expect(ratingSchema.safeParse({ projectId: "project", stars }).success).toBe(false);
  });

  it("trims optional feedback and rejects comments above the length limit", () => {
    expect(ratingSchema.parse({ projectId: "project", stars: 5, comment: " Útil. " }).comment).toBe(
      "Útil.",
    );
    expect(
      ratingSchema.safeParse({
        projectId: "project",
        stars: 5,
        comment: "a".repeat(MAX_RATING_COMMENT_LENGTH + 1),
      }).success,
    ).toBe(false);
  });
});

describe("ratingRefusal", () => {
  const project = { status: "published", ownerId: "owner", credits: [{ userId: "maker" }] };

  it("lets another member rate a published project", () => {
    expect(ratingRefusal(project, "visitor")).toBeUndefined();
  });

  it.each(["owner", "maker"])("refuses the creator %s", (userId) => {
    expect(ratingRefusal(project, userId)).toMatch(/projecto seu/);
  });

  it.each([null, { ...project, status: "draft" }, { ...project, status: "hidden" }])(
    "refuses a missing or unpublished project",
    (unpublished) => {
      expect(ratingRefusal(unpublished, "visitor")).toMatch(/não está publicado/);
    },
  );
});
