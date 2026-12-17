import { describe, expect, it } from "vitest";

import { BIO_MAX, deleteAccountSchema, profileSchema } from "@/features/profile/schema";

const base = {
  name: "Ana Paula",
  username: "anapaula",
  headline: "",
  bio: "",
  websiteUrl: "",
  githubUrl: "",
  linkedinUrl: "",
  showLocation: true,
};

describe("profileSchema", () => {
  it("stores empty text and empty links as nothing", () => {
    expect(profileSchema.parse(base)).toMatchObject({
      headline: null,
      bio: null,
      websiteUrl: null,
      githubUrl: null,
      linkedinUrl: null,
    });
  });

  it("accepts what it produced: the browser checks first, then the server checks again", () => {
    const filled = { ...base, headline: "Designer", githubUrl: "github.com/anapaula" };
    for (const input of [base, filled]) {
      const once = profileSchema.parse(input);
      expect(profileSchema.parse(once)).toEqual(once);
    }
  });

  it("accepts a link pasted without https", () => {
    const parsed = profileSchema.parse({ ...base, githubUrl: "github.com/anapaula" });
    expect(parsed.githubUrl).toBe("https://github.com/anapaula");
  });

  it.each([
    ["websiteUrl", "javascript:alert(1)"],
    ["websiteUrl", "http://exemplo.com"],
    ["websiteUrl", "https://utilizador:segredo@exemplo.com"],
    ["websiteUrl", "https://localhost"],
    ["websiteUrl", "data:text/html,<script>alert(1)</script>"],
    ["githubUrl", "https://github.com.evil.example/ana"],
    ["githubUrl", "https://evil.example/github.com/ana"],
    ["linkedinUrl", "https://github.com/ana"],
  ])("refuses %s = %s", (field, value) => {
    const result = profileSchema.safeParse({ ...base, [field]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });

  it("refuses a bio longer than the limit", () => {
    expect(profileSchema.safeParse({ ...base, bio: "a".repeat(BIO_MAX + 1) }).success).toBe(false);
  });

  it("needs a name", () => {
    expect(profileSchema.safeParse({ ...base, name: " " }).success).toBe(false);
  });
});

describe("deleteAccountSchema", () => {
  it("compares the typed username whatever its case", () => {
    expect(deleteAccountSchema.parse({ confirmation: " AnaPaula " }).confirmation).toBe("anapaula");
  });
});
