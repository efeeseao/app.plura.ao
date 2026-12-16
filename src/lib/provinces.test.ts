import { describe, expect, it } from "vitest";

import { provinces } from "@/lib/provinces";

describe("provinces", () => {
  it("has the 21 provinces, with unique keys and codes", () => {
    expect(provinces).toHaveLength(21);
    expect(new Set(provinces.map((province) => province.key)).size).toBe(21);
    expect(new Set(provinces.map((province) => province.code)).size).toBe(21);
  });

  it("is in alphabetical order", () => {
    const names = provinces.map((province) => province.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt")));
  });
});
