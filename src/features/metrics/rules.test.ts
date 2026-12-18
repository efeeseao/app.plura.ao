import { describe, expect, it } from "vitest";

import {
  countLabel,
  dayKeyOf,
  formatDay,
  isBot,
  isInsider,
  isMetricLink,
  lastDays,
  sourceLabel,
  sourceOf,
  visitCountry,
} from "@/features/metrics/rules";

const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

describe("dayKeyOf", () => {
  it("turns the day at midnight in Luanda, one hour before UTC", () => {
    expect(dayKeyOf(new Date("2026-12-17T22:59:59Z"))).toBe("2026-12-17");
    expect(dayKeyOf(new Date("2026-12-17T23:00:00Z"))).toBe("2026-12-18");
    expect(dayKeyOf(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("lastDays", () => {
  it("lists the days up to today, oldest first, across months", () => {
    expect(lastDays("2026-03-02", 4)).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
    expect(lastDays("2026-03-02", 1)).toEqual(["2026-03-02"]);
  });
});

describe("formatDay", () => {
  it("writes the day and the month", () => {
    expect(formatDay("2026-12-07")).toBe("7 de dezembro");
  });
});

describe("isBot", () => {
  it("lets browsers through", () => {
    expect(isBot(CHROME)).toBe(false);
  });
  it("refuses crawlers, link previews, tools and no name at all", () => {
    for (const agent of [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "WhatsApp/2.23.20.0 A",
      "curl/8.4.0",
      "Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/131.0.0.0 Safari/537.36",
      "",
      null,
    ]) {
      expect(isBot(agent)).toBe(true);
    }
  });
});

describe("sourceOf", () => {
  const host = "plura.ao";
  it("names the part of Plura a visit came from", () => {
    expect(sourceOf("/", host)).toBe("home");
    expect(sourceOf("/ranking/2026-W51", host)).toBe("ranking");
    expect(sourceOf("/projectos", host)).toBe("explore");
    expect(sourceOf("/projectos?categoria=saude", host)).toBe("explore");
    expect(sourceOf("/projectos?q=kitanda", host)).toBe("search");
    expect(sourceOf("/projectos/categorias/saude", host)).toBe("categories");
    expect(sourceOf("/projectos/outro", host)).toBe("project");
    expect(sourceOf("/anuncios", host)).toBe("announcements");
    expect(sourceOf("/mapa", host)).toBe("map");
    expect(sourceOf("/u/bruno", host)).toBe("profile");
    expect(sourceOf("/notificacoes", host)).toBe("notifications");
    expect(sourceOf("/definicoes", host)).toBe("plura");
  });
  it("reads Plura's own address the same way", () => {
    expect(sourceOf("https://plura.ao/ranking", host)).toBe("ranking");
    expect(sourceOf("http://localhost:3100/anuncios", "localhost:3100")).toBe("announcements");
  });
  it("keeps only the domain of another site", () => {
    expect(sourceOf("https://www.Google.com/search?q=segredo", host)).toBe("site:google.com");
    expect(sourceOf("https://t.co/abc", host)).toBe("site:t.co");
  });
  it("calls everything else direct", () => {
    expect(sourceOf("", host)).toBe("direct");
    expect(sourceOf(null, host)).toBe("direct");
    expect(sourceOf("android-app://com.example", host)).toBe("direct");
    expect(sourceOf("javascript:alert(1)", host)).toBe("direct");
  });
});

describe("sourceLabel", () => {
  it("names each source for the owner", () => {
    expect(sourceLabel("ranking")).toBe("Ranking");
    expect(sourceLabel("site:google.com")).toBe("google.com");
    expect(sourceLabel("unknown")).toBe("Outras páginas da Plura");
  });
});

describe("isMetricLink", () => {
  it("accepts only the links a project has", () => {
    expect(isMetricLink("main")).toBe(true);
    expect(isMetricLink("video")).toBe(true);
    expect(isMetricLink("mainUrl")).toBe(false);
    expect(isMetricLink(3)).toBe(false);
  });
});

describe("countLabel", () => {
  it("agrees with the number", () => {
    expect(countLabel(1, "visita", "visitas")).toBe("1 visita");
    expect(countLabel(0, "visita", "visitas")).toBe("0 visitas");
  });
});

describe("isInsider", () => {
  const project = { ownerId: "o", creatorIds: ["o", "c"] };
  it("counts visitors and other members", () => {
    expect(isInsider(null, project)).toBe(false);
    expect(isInsider({ id: "m", role: "user" }, project)).toBe(false);
  });
  it("leaves out the owner, the creators and the team", () => {
    expect(isInsider({ id: "o", role: "user" }, project)).toBe(true);
    expect(isInsider({ id: "c", role: "user" }, project)).toBe(true);
    expect(isInsider({ id: "m", role: "moderator" }, project)).toBe(true);
    expect(isInsider({ id: "a", role: "admin" }, project)).toBe(true);
  });
});

describe("visitCountry", () => {
  it("normalizes known codes, including Angola", () => {
    expect(visitCountry(" AO ")).toBe("ao");
    expect(visitCountry("PT")).toBe("pt");
  });

  it("allows the visitor to be counted without a country", () => {
    expect(visitCountry(null)).toBeNull();
    expect(visitCountry("XX")).toBeNull();
  });
});
