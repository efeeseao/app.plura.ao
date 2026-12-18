import { describe, expect, it, vi } from "vitest";

import { pageHref, pageNumber, paginate, slicePage } from "./pagination";

describe("pagination", () => {
  it.each(["0", "-1", "1.5", "abc", "9007199254740992"])("ignores page %s", (value) => {
    expect(pageNumber({ pagina: value })).toBe(1);
  });

  it("uses the first value of a repeated page parameter", () => {
    expect(pageNumber({ "pagina-votos": ["2", "3"] }, "pagina-votos")).toBe(2);
  });

  it("keeps the correct offset on the last page when some items have been removed", async () => {
    const read = vi.fn().mockResolvedValue(["last item"]);

    await expect(paginate(4, () => Promise.resolve(13), read)).resolves.toEqual({
      items: ["last item"],
      total: 13,
      page: 2,
      pages: 2,
      skip: 12,
    });
    expect(read).toHaveBeenCalledWith({ skip: 12, take: 12 });
  });

  it("does not fetch rows if the list is empty", async () => {
    const read = vi.fn();

    await expect(paginate(2, () => Promise.resolve(0), read)).resolves.toEqual(slicePage([], 2));
    expect(read).not.toHaveBeenCalled();
  });

  it("preserves filters and other sections when resetting one list to its first page", () => {
    const href = pageHref(
      "/projectos/exemplo",
      { q: "saúde", filtro: ["a", "b"], "pagina-anuncios": "2", "pagina-comentarios": "3" },
      1,
      "pagina-comentarios",
      "comentarios",
    );
    const url = new URL(href, "https://example.com");

    expect(url.searchParams.get("q")).toBe("saúde");
    expect(url.searchParams.getAll("filtro")).toEqual(["a", "b"]);
    expect(url.searchParams.get("pagina-anuncios")).toBe("2");
    expect(url.searchParams.has("pagina-comentarios")).toBe(false);
    expect(url.hash).toBe("#comentarios");
  });
});
