import { describe, expect, it } from "vitest";

import {
  clickRate,
  dayOf,
  endOfDay,
  fieldErrors,
  lastDayOf,
  pickOne,
  promotionSchema,
  promotionStatus,
  slotLabel,
  sponsoredLabel,
  sponsorSchema,
  startOfDay,
} from "@/features/promotions/rules";

const valid = {
  slot: "card",
  sponsored: true,
  advertiser: "Banco Exemplo",
  title: "Conta para quem cria",
  text: "Abra a conta em dez minutos.",
  cta: "Saber mais",
  url: "banco.example/conta",
  imageUrl: "",
  imageKey: "",
  startsOn: "2026-12-17",
  endsOn: "",
  position: "0",
};

const errorsOf = (input: object) => {
  const parsed = promotionSchema.safeParse(input);
  return parsed.success ? {} : fieldErrors(parsed.error);
};

describe("promotionSchema", () => {
  it("accepts a card and tidies its link", () => {
    const parsed = promotionSchema.parse(valid);
    expect(parsed.url).toBe("https://banco.example/conta");
    expect(parsed.imageUrl).toBeNull();
    expect(parsed.position).toBe(0);
  });
  it("refuses a link that is not https", () => {
    expect(errorsOf({ ...valid, url: "javascript:alert(1)" }).url).toMatch(/https/);
    expect(errorsOf({ ...valid, url: "http://banco.example" }).url).toMatch(/https/);
    expect(errorsOf({ ...valid, imageUrl: "data:image/png;base64,AAAA" }).imageUrl).toMatch(
      /https/,
    );
  });
  it("needs the name of who pays when it is sponsored, and not for a house notice", () => {
    expect(errorsOf({ ...valid, advertiser: " " }).advertiser).toMatch(/quem patrocina/);
    expect(errorsOf({ ...valid, advertiser: "", sponsored: false })).toEqual({});
  });
  it("needs an image for a slide, and for nothing else", () => {
    expect(errorsOf({ ...valid, slot: "carousel" }).imageUrl).toMatch(/imagem/);
    expect(errorsOf({ ...valid, slot: "carousel", imageUrl: "https://img.example/a.png" })).toEqual(
      {},
    );
    expect(errorsOf({ ...valid, slot: "banner" })).toEqual({});
  });
  it("refuses an unknown space, dates that do not exist and an end before the start", () => {
    expect(errorsOf({ ...valid, slot: "popup" }).slot).toBeDefined();
    expect(errorsOf({ ...valid, startsOn: "17/12/2026" }).startsOn).toBeDefined();
    expect(errorsOf({ ...valid, startsOn: "2026-13-40" }).startsOn).toBeDefined();
    expect(errorsOf({ ...valid, endsOn: "2026-12-16" }).endsOn).toMatch(/antes/);
    expect(errorsOf({ ...valid, endsOn: "2026-12-17" })).toEqual({});
  });
  it("keeps the texts short and the position a small whole number", () => {
    expect(errorsOf({ ...valid, title: "ab" }).title).toBeDefined();
    expect(errorsOf({ ...valid, title: "a".repeat(91) }).title).toBeDefined();
    expect(errorsOf({ ...valid, text: "a".repeat(201) }).text).toBeDefined();
    expect(errorsOf({ ...valid, position: "-1" }).position).toBeDefined();
    expect(errorsOf({ ...valid, position: "1.5" }).position).toBeDefined();
    expect(errorsOf({ ...valid, position: "abc" }).position).toBeDefined();
  });
});

describe("sponsorSchema", () => {
  const sponsor = {
    name: "Banco Exemplo",
    url: "banco.example",
    logoUrl: "",
    logoKey: "",
    category: "",
    position: "1",
  };
  it("accepts a sponsor of the platform or of a category that exists", () => {
    expect(sponsorSchema.safeParse(sponsor).success).toBe(true);
    expect(sponsorSchema.safeParse({ ...sponsor, category: "health" }).success).toBe(true);
    expect(sponsorSchema.safeParse({ ...sponsor, category: "nada" }).success).toBe(false);
    expect(sponsorSchema.safeParse({ ...sponsor, name: "" }).success).toBe(false);
  });
});

describe("days", () => {
  it("start and end on Luanda's midnight, one hour before UTC's", () => {
    expect(startOfDay("2026-12-17").toISOString()).toBe("2026-12-16T23:00:00.000Z");
    expect(endOfDay("2026-12-17").toISOString()).toBe("2026-12-17T23:00:00.000Z");
  });
  it("go back to the same day", () => {
    expect(dayOf(startOfDay("2026-12-17"))).toBe("2026-12-17");
    expect(lastDayOf(endOfDay("2026-12-17"))).toBe("2026-12-17");
  });
});

describe("promotionStatus", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  const base = { active: true, startsAt: new Date("2026-12-01T00:00:00Z"), endsAt: null };
  it("tells running, scheduled, paused and ended apart", () => {
    expect(promotionStatus(base, now)).toBe("running");
    expect(promotionStatus({ ...base, startsAt: new Date("2026-12-18T00:00:00Z") }, now)).toBe(
      "scheduled",
    );
    expect(promotionStatus({ ...base, active: false }, now)).toBe("paused");
    expect(promotionStatus({ ...base, endsAt: now }, now)).toBe("ended");
    expect(promotionStatus({ ...base, active: false, endsAt: now }, now)).toBe("ended");
    expect(promotionStatus({ ...base, endsAt: new Date("2026-12-17T12:00:01Z") }, now)).toBe(
      "running",
    );
  });
});

describe("sponsoredLabel", () => {
  it("always names what is paid for, and never labels a house notice", () => {
    expect(sponsoredLabel({ sponsored: true, advertiser: "Unitel" })).toBe(
      "Patrocinado por Unitel",
    );
    expect(sponsoredLabel({ sponsored: true, advertiser: "" })).toBe("Patrocinado");
    expect(sponsoredLabel({ sponsored: false, advertiser: "Plura" })).toBe("");
  });
});

describe("pickOne", () => {
  it("spreads the roll over the list and never falls off it", () => {
    expect(pickOne(["a", "b", "c"], 0)).toBe("a");
    expect(pickOne(["a", "b", "c"], 0.5)).toBe("b");
    expect(pickOne(["a", "b", "c"], 0.999)).toBe("c");
    expect(pickOne(["a", "b", "c"], 1)).toBe("c");
    expect(pickOne<string>([], 0.3)).toBeUndefined();
  });
});

describe("slotLabel", () => {
  it("names each space", () => {
    expect(slotLabel("banner")).toBe("Faixa no topo");
    expect(slotLabel("x")).toBe("x");
  });
});

describe("clickRate", () => {
  it("is the clicks for every hundred people who saw it", () => {
    expect(clickRate(200, 9)).toBe("4,5%");
    expect(clickRate(3, 1)).toBe("33,3%");
    expect(clickRate(10, 0)).toBe("0%");
  });
  it("says nothing before anyone saw it, and never goes past all of them", () => {
    expect(clickRate(0, 0)).toBe("");
    expect(clickRate(0, 2)).toBe("");
    expect(clickRate(2, 5)).toBe("100%");
  });
});
