import { describe, expect, it } from "vitest";

import { looksLikeSlug, slugCandidates, slugFromName } from "@/features/projects/slug";

describe("slugFromName", () => {
  it.each([
    ["Kitanda Fácil 2.0", "kitanda-facil-2-0"],
    ["  Água & Energia!  ", "agua-energia"],
    ["Meus", "projecto"],
    ["🙂", "projecto"],
    ["../../admin", "admin"],
    ["a".repeat(80), "a".repeat(50)],
  ])("turns %s into %s", (name, slug) => {
    expect(slugFromName(name)).toBe(slug);
  });

  it("always gives an address the site accepts", () => {
    for (const name of ["Kitanda Fácil", "x", "<script>alert(1)</script>", "Zé -- do -- Pipo"]) {
      for (const candidate of slugCandidates(name)) {
        expect(looksLikeSlug(candidate)).toBe(true);
      }
    }
  });

  it("tries the plain address first, then numbered ones", () => {
    expect(slugCandidates("Kitanda", 3)).toEqual(["kitanda", "kitanda-2", "kitanda-3"]);
  });
});

describe("looksLikeSlug", () => {
  it.each(["Kitanda", "kitanda_facil", "-kitanda", "kitanda--facil", "a/b", ""])(
    "refuses %s",
    (value) => {
      expect(looksLikeSlug(value)).toBe(false);
    },
  );
});
