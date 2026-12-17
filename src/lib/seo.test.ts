import { afterEach, describe, expect, it, vi } from "vitest";

import { absolute, pageMeta, serializeJsonLd, siteUrl, summarize } from "@/lib/seo";
import { faqGraph, profileGraph, projectGraph, siteGraph } from "@/lib/structured-data";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("siteUrl and absolute", () => {
  it("drop the slash at the end of the configured address", () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://plura.ao/");
    expect(siteUrl()).toBe("https://plura.ao");
    expect(absolute("/projectos")).toBe("https://plura.ao/projectos");
    expect(absolute("mapa")).toBe("https://plura.ao/mapa");
  });
  it("leave a full address alone", () => {
    expect(absolute("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png");
  });
});

describe("summarize", () => {
  it("keeps a short text and tidies its spaces", () => {
    expect(summarize("  Um  texto\ncurto. ")).toBe("Um texto curto.");
  });
  it("cuts a long text at a word, within the limit", () => {
    const text = "palavra ".repeat(60);
    const short = summarize(text, 160);
    expect(short.length).toBeLessThanOrEqual(160);
    expect(short.endsWith("…")).toBe(true);
    expect(short).not.toMatch(/palavr…$/);
  });
});

describe("pageMeta", () => {
  const meta = pageMeta({ title: "Explorar", description: "Projectos.", path: "/projectos" });
  it("names the site in the title and gives the page one address", () => {
    expect(meta.title).toBe("Explorar · Plura");
    expect(meta.alternates).toEqual({ canonical: "/projectos" });
  });
  it("writes the whole card, with a picture", () => {
    expect(meta.openGraph).toMatchObject({ siteName: "Plura", url: "/projectos", type: "website" });
    expect(JSON.stringify(meta.openGraph)).toContain('"/og"');
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
  });
  it("keeps the title as given when asked", () => {
    expect(
      pageMeta({ title: "Plura", description: "x", path: "/", absoluteTitle: true }).title,
    ).toBe("Plura");
  });
});

describe("serializeJsonLd", () => {
  it("cannot be closed by what a person wrote", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("structured data", () => {
  it("describes the site with a way to search it", () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://plura.ao");
    const text = JSON.stringify(siteGraph());
    expect(text).toContain("https://plura.ao/projectos?q={search_term_string}");
    expect(text).toContain('"Organization"');
  });

  const project = {
    slug: "cartao-sos",
    name: "Cartão SOS",
    tagline: "Dados de emergência no bolso.",
    description: "Uma descrição.",
    logoUrl: null,
    cover: "https://cdn.example.com/capa.png",
    mainCategory: "finance",
    mainUrl: "https://cartaosos.example.com",
    upvotes: 3,
    commentCount: 2,
    publishedAt: new Date("2026-12-01T10:00:00Z"),
    updatedAt: new Date("2026-12-10T10:00:00Z"),
    owner: { name: "Weza Cardoso", username: "weza" },
  };

  it("describes a project, its maker and the way to it", () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://plura.ao");
    const [page, product, crumbs] = projectGraph(project)["@graph"];
    expect(page).toMatchObject({
      "@type": "WebPage",
      url: "https://plura.ao/projectos/cartao-sos",
    });
    expect(product).toMatchObject({
      "@type": "SoftwareApplication",
      url: "https://cartaosos.example.com",
      image: "https://cdn.example.com/capa.png",
      author: { name: "Weza Cardoso", url: "https://plura.ao/@weza" },
    });
    expect(JSON.stringify(crumbs)).toContain("https://plura.ao/projectos/categorias/finance");
  });

  it("names nobody when the owner has no public profile", () => {
    const [, product] = projectGraph({ ...project, owner: null, mainUrl: null })["@graph"];
    expect(product).not.toHaveProperty("author");
  });

  it("describes a person with only the links they gave", () => {
    const profile = profileGraph({
      username: "weza",
      name: "Weza Cardoso",
      image: null,
      headline: "Designer",
      bio: null,
      links: [null, "https://github.com/weza", null],
      memberSince: new Date("2026-01-01T00:00:00Z"),
    });
    expect(profile.mainEntity).toMatchObject({
      alternateName: "@weza",
      description: "Designer",
      sameAs: ["https://github.com/weza"],
    });
    expect(profile.mainEntity).not.toHaveProperty("image");
  });

  it("writes questions with their answers", () => {
    const faq = faqGraph([{ question: "Custa?", answer: "Não." }]);
    expect(faq.mainEntity[0]).toMatchObject({ name: "Custa?", acceptedAnswer: { text: "Não." } });
  });
});
