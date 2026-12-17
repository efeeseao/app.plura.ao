import { describe, expect, it } from "vitest";

import {
  announcementSchema,
  announceRefusal,
  formatMonth,
  isPastMonth,
  kindLabel,
  supportRefusal,
  supportsLabel,
} from "@/features/announcements/rules";

const WEEK = "2026-W51";
const published = { status: "published", availability: "available" };

describe("announcementSchema", () => {
  const base = {
    projectId: "p1",
    kind: "presentation",
    title: "Chegámos a Benguela",
    body: "A partir de hoje entregamos também em Benguela.",
  };

  it("accepts a complete announcement and trims it", () => {
    const parsed = announcementSchema.parse({ ...base, title: "  Chegámos a Benguela  " });
    expect(parsed.title).toBe("Chegámos a Benguela");
  });

  it("refuses an unknown kind, a short title and a thin body", () => {
    expect(announcementSchema.safeParse({ ...base, kind: "launch" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, title: "Olá" }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, body: "Novidades." }).success).toBe(false);
  });

  it("limits the title and the body", () => {
    expect(announcementSchema.safeParse({ ...base, title: "a".repeat(81) }).success).toBe(false);
    expect(announcementSchema.safeParse({ ...base, body: "a".repeat(1001) }).success).toBe(false);
  });
});

describe("announceRefusal", () => {
  it("lets a published project announce", () => {
    expect(announceRefusal(published, "presentation", [], WEEK)).toBeUndefined();
  });

  it("refuses a project that is not public", () => {
    expect(announceRefusal({ ...published, status: "draft" }, "presentation", [], WEEK)).toMatch(
      /publicado/,
    );
    expect(announceRefusal({ ...published, status: "hidden" }, "presentation", [], WEEK)).toMatch(
      /publicado/,
    );
  });

  it("allows one announcement a week", () => {
    const earlier = [{ kind: "presentation", status: "published", weekKey: WEEK }];
    expect(announceRefusal(published, "major-update", earlier, WEEK)).toMatch(/esta semana/);
    expect(announceRefusal(published, "major-update", earlier, "2026-W52")).toBeUndefined();
  });

  it("counts an announcement the team hid as this week's", () => {
    const earlier = [{ kind: "presentation", status: "hidden", weekKey: WEEK }];
    expect(announceRefusal(published, "major-update", earlier, WEEK)).toMatch(/esta semana/);
  });

  it("waits for the one in review", () => {
    const earlier = [{ kind: "presentation", status: "in-review", weekKey: null }];
    expect(announceRefusal(published, "major-update", earlier, WEEK)).toMatch(/em revisão/);
  });

  it("does not hold a rejected announcement against the project", () => {
    const earlier = [{ kind: "first-version", status: "rejected", weekKey: null }];
    expect(announceRefusal(published, "first-version", earlier, WEEK)).toBeUndefined();
  });

  it("allows a first version once", () => {
    const earlier = [{ kind: "first-version", status: "published", weekKey: "2026-W40" }];
    expect(announceRefusal(published, "first-version", earlier, WEEK)).toMatch(
      /só se anuncia uma vez/,
    );
    expect(announceRefusal(published, "major-update", earlier, WEEK)).toBeUndefined();
  });

  it("asks for something people can try before a first version", () => {
    for (const availability of ["unavailable", "waitlist", null]) {
      expect(
        announceRefusal({ status: "published", availability }, "first-version", [], WEEK),
      ).toMatch(/experimentar/);
      expect(
        announceRefusal({ status: "published", availability }, "presentation", [], WEEK),
      ).toBeUndefined();
    }
    expect(
      announceRefusal(
        { status: "published", availability: "public-beta" },
        "first-version",
        [],
        WEEK,
      ),
    ).toBeUndefined();
  });
});

describe("supportRefusal", () => {
  const project = { status: "published", ownerId: "rui", creditedIds: ["eva"] };
  const live = { status: "published", weekKey: WEEK, project };

  it("lets a member support this week's announcement", () => {
    expect(supportRefusal(live, "ana", WEEK)).toBeUndefined();
  });

  it("refuses the project's own people", () => {
    expect(supportRefusal(live, "rui", WEEK)).toMatch(/seu projecto/);
    expect(supportRefusal(live, "eva", WEEK)).toMatch(/seu projecto/);
  });

  it("closes with the week", () => {
    expect(supportRefusal(live, "ana", "2026-W52")).toMatch(/já fechou/);
  });

  it("refuses what is not public", () => {
    expect(supportRefusal(null, "ana", WEEK)).toMatch(/disponível/);
    expect(supportRefusal({ ...live, status: "hidden" }, "ana", WEEK)).toMatch(/disponível/);
    expect(supportRefusal({ ...live, status: "in-review", weekKey: null }, "ana", WEEK)).toMatch(
      /disponível/,
    );
    expect(
      supportRefusal({ ...live, project: { ...project, status: "hidden" } }, "ana", WEEK),
    ).toMatch(/disponível/);
  });
});

describe("labels", () => {
  it("names the kinds and counts the supports", () => {
    expect(kindLabel("first-version")).toBe("Primeira versão");
    expect(kindLabel("x")).toBe("x");
    expect(supportsLabel(0)).toBe("0 apoios");
    expect(supportsLabel(1)).toBe("1 apoio");
  });

  it("writes a month out, and nothing for what is not one", () => {
    expect(formatMonth("2023-03")).toBe("março de 2023");
    expect(formatMonth("2023-13")).toBeNull();
    expect(formatMonth("2023")).toBeNull();
    expect(formatMonth(null)).toBeNull();
  });

  it("accepts a month that has begun, and no other", () => {
    const now = new Date("2026-12-17T10:00:00Z");
    expect(isPastMonth("2026-12", now)).toBe(true);
    expect(isPastMonth("2019-01", now)).toBe(true);
    expect(isPastMonth("2027-01", now)).toBe(false);
    expect(isPastMonth("1989-12", now)).toBe(false);
    expect(isPastMonth("2026-1", now)).toBe(false);
  });
});
