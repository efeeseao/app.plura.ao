import { describe, expect, it } from "vitest";

import {
  creditSchema,
  draftSchema,
  emptyProject,
  fieldStep,
  publishSchema,
  TAGLINE_MAX,
} from "@/features/projects/schema";

const ready = {
  ...emptyProject,
  name: "Kitanda Fácil",
  tagline: "Compras do mercado entregues em casa, em Luanda.",
  mainCategory: "e-commerce",
  stage: "production",
  availability: "available",
  mainUrl: "https://kitanda.example",
};

const errorsOf = (schema: typeof draftSchema, value: unknown) =>
  schema.safeParse(value).error?.issues.map((issue) => String(issue.path[0])) ?? [];

describe("draftSchema", () => {
  it("lets an empty draft be saved: nothing is required", () => {
    expect(draftSchema.safeParse(emptyProject).success).toBe(true);
  });

  it("accepts what it produced: the browser checks first, then the server checks again", () => {
    const once = draftSchema.parse({ ...ready, name: "  Kitanda Fácil  " });
    expect(once.name).toBe("Kitanda Fácil");
    expect(draftSchema.parse(once)).toEqual(once);
  });

  it.each([
    ["mainUrl", "javascript:alert(1)"],
    ["mainUrl", "http://exemplo.com"],
    ["sourceUrl", "https://utilizador:segredo@exemplo.com"],
    ["demoUrl", "data:text/html,<script>alert(1)</script>"],
    ["videoUrl", "https://exemplo.com/video.mp4"],
    ["videoUrl", "https://youtube.com.evil.example/watch"],
    ["mainCategory", "nao-existe"],
    ["stage", "finished"],
    ["baseCountry", "zz"],
    ["baseProvince", "lisboa"],
  ])("refuses %s = %s", (field, value) => {
    expect(errorsOf(draftSchema, { ...emptyProject, [field]: value })).toEqual([field]);
  });

  it("accepts a video on YouTube or Vimeo", () => {
    for (const videoUrl of ["https://www.youtube.com/watch?v=abc", "https://vimeo.com/123"]) {
      expect(draftSchema.safeParse({ ...emptyProject, videoUrl }).success).toBe(true);
    }
  });

  it("refuses unknown, repeated or too many list answers", () => {
    expect(errorsOf(draftSchema, { ...emptyProject, requests: ["money"] })).toEqual(["requests"]);
    expect(errorsOf(draftSchema, { ...emptyProject, requests: ["feedback", "feedback"] })).toEqual([
      "requests",
    ]);
    expect(
      errorsOf(draftSchema, {
        ...emptyProject,
        secondaryCategories: ["design", "health", "music"],
      }),
    ).toEqual(["secondaryCategories"]);
  });

  it("does not let the main category be repeated as a secondary one", () => {
    expect(errorsOf(draftSchema, { ...ready, secondaryCategories: ["e-commerce"] })).toEqual([
      "secondaryCategories",
    ]);
  });

  it("refuses a short description over the limit", () => {
    expect(
      errorsOf(draftSchema, { ...emptyProject, tagline: "a".repeat(TAGLINE_MAX + 1) }),
    ).toEqual(["tagline"]);
  });
});

describe("publishSchema", () => {
  it("accepts a project with everything a public page needs", () => {
    expect(publishSchema.safeParse(ready).success).toBe(true);
  });

  it("names every answer that is missing", () => {
    expect(errorsOf(publishSchema, emptyProject).sort()).toEqual(
      ["availability", "mainCategory", "name", "stage", "tagline"].sort(),
    );
  });

  it("asks for the main link only when the project can be tried", () => {
    expect(errorsOf(publishSchema, { ...ready, mainUrl: "" })).toEqual(["mainUrl"]);
    const idea = { ...ready, stage: "idea", availability: "unavailable", mainUrl: "" };
    expect(publishSchema.safeParse(idea).success).toBe(true);
  });

  it("knows the step of every field, to lead the person to the problem", () => {
    expect(Object.keys(fieldStep).sort()).toEqual(Object.keys(emptyProject).sort());
  });
});

describe("creditSchema", () => {
  it("takes a username with or without the @, in any case", () => {
    expect(creditSchema.parse({ username: " @AnaPaula ", role: "Design" }).username).toBe(
      "anapaula",
    );
  });

  it("takes an empty username: the owner crediting themselves", () => {
    expect(creditSchema.parse({ username: "", role: "Fundadora" }).username).toBe("");
  });

  it("needs a role", () => {
    expect(creditSchema.safeParse({ username: "ana", role: "" }).success).toBe(false);
  });
});
