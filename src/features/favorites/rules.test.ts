import { describe, expect, it } from "vitest";

import {
  arrange,
  categoryCounts,
  favoriteSchema,
  favoritesHref,
  parseFavoriteParams,
  parsePendingFavorite,
} from "@/features/favorites/rules";

describe("favoriteSchema", () => {
  it("needs a project and a yes or no", () => {
    expect(favoriteSchema.safeParse({ projectId: "abc", saved: true }).success).toBe(true);
    expect(favoriteSchema.safeParse({ projectId: "", saved: true }).success).toBe(false);
    expect(favoriteSchema.safeParse({ projectId: "abc", saved: "sim" }).success).toBe(false);
  });
});

describe("parsePendingFavorite", () => {
  it("accepts an id and nothing else", () => {
    expect(parsePendingFavorite("cmabc123_-")).toBe("cmabc123_-");
    expect(parsePendingFavorite(undefined)).toBeNull();
    expect(parsePendingFavorite("")).toBeNull();
    expect(parsePendingFavorite("a b")).toBeNull();
    expect(parsePendingFavorite("../x")).toBeNull();
    expect(parsePendingFavorite("a".repeat(65))).toBeNull();
  });
});

describe("parseFavoriteParams", () => {
  it("defaults to the latest saved, with no filter", () => {
    expect(parseFavoriteParams({})).toEqual({ sort: "recentes", category: undefined });
  });
  it("reads the order and a category that exists", () => {
    expect(parseFavoriteParams({ ordem: "nome", categoria: "health" })).toEqual({
      sort: "nome",
      category: "health",
    });
  });
  it("ignores what it does not know", () => {
    expect(parseFavoriteParams({ ordem: "votos", categoria: "nada" })).toEqual({
      sort: "recentes",
      category: undefined,
    });
    expect(parseFavoriteParams({ ordem: ["nome", "x"] }).sort).toBe("nome");
  });
});

describe("favoritesHref", () => {
  it("leaves the defaults out of the address", () => {
    expect(favoritesHref({})).toBe("/favoritos");
    expect(favoritesHref({ sort: "recentes" })).toBe("/favoritos");
    expect(favoritesHref({ sort: "nome", category: "health" })).toBe(
      "/favoritos?ordem=nome&categoria=health",
    );
  });
});

const saved = [
  { name: "banana", mainCategory: "health", savedAt: new Date("2026-12-01") },
  { name: "Ábaco", mainCategory: "education", savedAt: new Date("2026-12-03") },
  { name: "Cesto", mainCategory: "health", savedAt: new Date("2026-12-02") },
  { name: "Dado", mainCategory: null, savedAt: new Date("2026-11-01") },
];

describe("arrange", () => {
  it("puts the latest saved first", () => {
    expect(arrange(saved, { sort: "recentes" }).map((p) => p.name)).toEqual([
      "Ábaco",
      "Cesto",
      "banana",
      "Dado",
    ]);
  });
  it("orders by name as a person would, whatever the case or the accents", () => {
    expect(arrange(saved, { sort: "nome" }).map((p) => p.name)).toEqual([
      "Ábaco",
      "banana",
      "Cesto",
      "Dado",
    ]);
  });
  it("narrows to one category and leaves the list given untouched", () => {
    expect(arrange(saved, { sort: "nome", category: "health" }).map((p) => p.name)).toEqual([
      "banana",
      "Cesto",
    ]);
    expect(saved[0]?.name).toBe("banana");
  });
});

describe("categoryCounts", () => {
  it("counts each category, the biggest first, and skips projects without one", () => {
    const counts = categoryCounts(saved);
    expect(counts.map((c) => [c.key, c.count])).toEqual([
      ["health", 2],
      ["education", 1],
    ]);
    expect(counts[0]?.name).toBe("Saúde");
  });
});
