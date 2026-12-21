import { describe, expect, it } from "vitest";

import {
  exploreHref,
  exploreOrder,
  exploreWhere,
  normalizeText,
  parseExploreParams,
  searchTextOf,
  searchWords,
} from "@/features/projects/search";

const now = new Date("2026-12-16T12:00:00Z");

describe("normalizeText", () => {
  it("drops accents, case and extra spaces", () => {
    expect(normalizeText("  Saúde   PÚBLICA\nem Benguela ")).toBe("saude publica em benguela");
  });
});

describe("searchTextOf", () => {
  it("includes the names of the categories, so a category can be searched for", () => {
    const text = searchTextOf({
      name: "Kitanda Fácil",
      tagline: "Compras entregues em casa",
      description: "",
      mainCategory: "payments",
      secondaryCategories: ["health"],
    });
    expect(text).toContain("kitanda facil");
    expect(text).toContain("pagamentos");
    expect(text).toContain("saude");
  });
});

describe("searchWords", () => {
  it("splits a search into normalised words", () => {
    expect(searchWords(" Saúde  móvel ")).toEqual(["saude", "movel"]);
  });

  it("keeps only the first few words", () => {
    expect(searchWords("a b c d e f g h")).toHaveLength(5);
  });

  it("gives nothing for no search", () => {
    expect(searchWords(undefined)).toEqual([]);
  });
});

describe("parseExploreParams", () => {
  it("preserves the recommendation sort alongside filters and a page number", () => {
    const params = parseExploreParams({ ordem: "para-si", categoria: "health", pagina: "2" });

    expect(exploreHref(params)).toBe("/projectos?categoria=health&ordem=para-si&pagina=2");
  });

  it("reads known filters", () => {
    expect(
      parseExploreParams({ q: " kitanda ", categoria: "health", fase: "idea", pagina: "3" }),
    ).toEqual({ q: "kitanda", categoria: "health", fase: "idea", pagina: 3 });
  });

  it.each([
    [{ categoria: "nao-existe" }],
    [{ fase: "'; drop table project; --" }],
    [{ provincia: "lisboa" }],
    [{ pais: "zz" }],
    [{ pagina: "0" }],
    [{ pagina: "9007199254740992" }],
    [{ pagina: "abc" }],
    [{ ordem: "votos" }],
    [{ q: "a".repeat(81) }],
    [{ desconhecido: "x" }],
  ])("ignores %j instead of failing", (raw) => {
    expect(parseExploreParams(raw)).toEqual({});
  });

  it("takes the first of a repeated value", () => {
    expect(parseExploreParams({ fase: ["idea", "prototype"] })).toEqual({ fase: "idea" });
  });
});

describe("exploreHref", () => {
  it("writes the filters into the address and leaves out the first page", () => {
    expect(exploreHref({ q: "saúde móvel", fase: "idea", pagina: 1 })).toBe(
      "/projectos?q=sa%C3%BAde+m%C3%B3vel&fase=idea",
    );
    expect(exploreHref({})).toBe("/projectos");
    expect(exploreHref({ pagina: 2 }, "/projectos/categorias/saude")).toBe(
      "/projectos/categorias/saude?pagina=2",
    );
  });
});

describe("exploreWhere", () => {
  it("always keeps to published projects", () => {
    expect(exploreWhere({}, now).status).toBe("published");
    expect(exploreWhere({ q: "x", fase: "idea" }, now).status).toBe("published");
  });

  it("asks for every word of the search", () => {
    expect(exploreWhere({ q: "Saúde móvel" }, now).AND).toEqual([
      { searchText: { contains: "saude" } },
      { searchText: { contains: "movel" } },
    ]);
  });

  it.each(["app", "Aplicações"])("searches both names for %s", (q) => {
    expect(exploreWhere({ q }, now).AND).toEqual([
      {
        OR: [" app ", " apps ", " aplicacao ", " aplicacoes "].map((contains) => ({
          searchText: { contains },
        })),
      },
    ]);
  });

  it.each(["IA", "Inteligência Artificial"])(
    "requires other words while matching the full synonym %s",
    (term) => {
      expect(exploreWhere({ q: `Saúde ${term}` }, now).AND).toEqual([
        { searchText: { contains: "saude" } },
        {
          OR: [
            { searchText: { contains: " ia " } },
            { searchText: { contains: " inteligencia artificial " } },
          ],
        },
      ]);
    },
  );

  it("delimits acronyms even next to punctuation", () => {
    const text = searchTextOf({
      name: "IA: Teste",
      tagline: "Tecnologia agrícola",
      description: "Uma aplicação.",
      mainCategory: null,
      secondaryCategories: [],
    });
    expect(text).toBe(" ia teste tecnologia agricola uma aplicacao ");
  });

  it("finds a category whether it is the main or a secondary one", () => {
    expect(exploreWhere({ categoria: "health" }, now).AND).toEqual([
      { OR: [{ mainCategory: "health" }, { secondaryCategories: { has: "health" } }] },
    ]);
  });

  it("treats a province as being in Angola, whatever country is given", () => {
    expect(exploreWhere({ provincia: "huambo", pais: "pt" }, now)).toMatchObject({
      baseCountry: "ao",
      baseProvince: "huambo",
    });
    expect(exploreWhere({ pais: "pt" }, now)).toMatchObject({ baseCountry: "pt" });
  });

  it("limits to the last 7 days for this week", () => {
    expect(exploreWhere({ periodo: "semana" }, now).publishedAt).toEqual({
      gte: new Date("2026-12-09T12:00:00Z"),
    });
  });
});

describe("exploreOrder", () => {
  it("is newest first unless asked otherwise", () => {
    expect(exploreOrder({})).toEqual([{ publishedAt: "desc" }]);
    expect(exploreOrder({ ordem: "nome" })[0]).toEqual({ name: "asc" });
  });

  it("can put the most supported first, the newest breaking ties", () => {
    expect(exploreOrder({ ordem: "apoiados" })).toEqual([
      { upvotes: "desc" },
      { publishedAt: "desc" },
    ]);
  });
});
