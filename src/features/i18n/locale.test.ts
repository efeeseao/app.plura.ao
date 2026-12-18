import { describe, expect, it } from "vitest";

import { isPublicPath, localizedHref, splitLocale } from "./locale";
import { translations } from "./translate";

describe("public language URLs", () => {
  it("keeps Portuguese paths canonical and uses an English prefix", () => {
    expect(localizedHref("/", "en")).toBe("/en");
    expect(localizedHref("/en/termos", "pt")).toBe("/termos");
    expect(splitLocale("/en/@wezas")).toEqual({
      locale: "en",
      path: "/@wezas",
      prefixed: true,
    });
  });

  it("preserves repeated filters, pagination and section links", () => {
    const state = "?q=saude&filtro=a&filtro=b&pagina=2#comentarios";
    expect(localizedHref(`/projectos${state}`, "en")).toBe(`/en/projectos${state}`);
    expect(localizedHref(`/en/projectos${state}`, "pt")).toBe(`/projectos${state}`);
  });

  it.each(["/projectos/meus", "/admin/projectos", "/entrar", "/favoritos", "/api/auth"])(
    "leaves %s outside the public language switch",
    (href) => {
      expect(isPublicPath(href)).toBe(false);
      expect(localizedHref(href, "en")).toBe(href);
    },
  );
});

describe("public translations", () => {
  it("formats an English message without altering its interpolated project title", () => {
    expect(translations("en")`Votos em ${"Cartão SOS"}`).toBe("Votes for Cartão SOS");
    expect(translations("pt")`Votos em ${"Cartão SOS"}`).toBe("Votos em Cartão SOS");
  });

  it("keeps whitespace around translated inline text", () => {
    expect(translations("en")(" Publicar projecto ")).toBe(" Publish a project ");
  });
});
