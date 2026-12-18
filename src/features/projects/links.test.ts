import { describe, expect, it } from "vitest";

import { linkHost, linkKey, linkKeysOf, projectLink, sharesLink } from "@/features/projects/links";

describe("linkKey", () => {
  it("ignores the scheme, www, capitals, the last slash and the fragment", () => {
    const key = "exemplo.ao/app";
    expect(linkKey("https://exemplo.ao/app")).toBe(key);
    expect(linkKey("http://www.Exemplo.AO/App/")).toBe(key);
    expect(linkKey("https://m.exemplo.ao/app#precos")).toBe(key);
    expect(linkKey("  https://exemplo.ao/app/index.html ")).toBe(key);
  });
  it("ignores what trackers add and keeps what names the page", () => {
    expect(linkKey("https://exemplo.ao/?utm_source=plura&ref=x&fbclid=1")).toBe("exemplo.ao");
    expect(linkKey("https://play.google.com/store/apps/details?hl=pt&id=ao.exemplo")).toBe(
      "play.google.com/store/apps/details?hl=pt&id=ao.exemplo",
    );
    expect(linkKey("https://play.google.com/store/apps/details?id=ao.exemplo&hl=pt")).toBe(
      linkKey("https://play.google.com/store/apps/details?hl=pt&id=ao.exemplo"),
    );
  });
  it("tells different pages of the same site apart", () => {
    expect(linkKey("https://github.com/ana/um")).not.toBe(linkKey("https://github.com/ana/dois"));
    expect(linkKey("https://um.exemplo.ao")).not.toBe(linkKey("https://dois.exemplo.ao"));
  });
  it("finds nothing in the front page of a site shared by many projects", () => {
    expect(linkKey("https://github.com/")).toBeNull();
    expect(linkKey("https://www.instagram.com")).toBeNull();
    expect(linkKey("https://github.com/ana")).toBe("github.com/ana");
  });
  it("finds nothing in what is not a web link", () => {
    for (const value of [
      null,
      undefined,
      "",
      "exemplo.ao",
      "mailto:ana@exemplo.ao",
      "javascript:1",
    ]) {
      expect(linkKey(value)).toBeNull();
    }
  });
});

describe("linkHost", () => {
  it("gives the site without www", () => {
    expect(linkHost("https://WWW.Exemplo.ao/x")).toBe("exemplo.ao");
    expect(linkHost("nada")).toBeNull();
  });
});

describe("linkKeysOf and sharesLink", () => {
  it("collects keys without repeats or empties", () => {
    expect(linkKeysOf(["https://a.ao", "http://www.a.ao/", null, "x", "https://b.ao"])).toEqual([
      "a.ao",
      "b.ao",
    ]);
  });
  it("says when two projects share a destination, whichever field holds it", () => {
    expect(sharesLink(["https://a.ao", null], [null, "http://www.a.ao/"])).toBe(true);
    expect(sharesLink(["https://a.ao"], ["https://b.ao"])).toBe(false);
    expect(sharesLink([], [])).toBe(false);
    expect(sharesLink(["https://github.com"], ["https://github.com/"])).toBe(false);
  });
});

describe("projectLink", () => {
  it("keeps the exact link when tagging is off", () => {
    const url = "https://example.com/view?utm_source=other#demo";
    expect(projectLink(url, false)).toBe(url);
  });

  it("sets the Plura source and keeps other parameters and the fragment", () => {
    expect(projectLink("https://example.com/view?id=42&utm_source=other#demo", true)).toBe(
      "https://example.com/view?id=42&utm_source=plura#demo",
    );
  });
});
