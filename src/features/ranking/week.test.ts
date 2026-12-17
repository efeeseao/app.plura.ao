import { describe, expect, it } from "vitest";

import {
  monthKeyOf,
  nextWeek,
  previousWeek,
  timeLeft,
  weekDates,
  weekFromKey,
  weekOf,
  weekTitle,
} from "@/features/ranking/week";

const at = (iso: string) => new Date(iso);

describe("weekOf", () => {
  it("runs from Monday to Monday at midnight in Luanda", () => {
    const week = weekOf(at("2026-12-17T10:00:00Z"));
    expect(week.key).toBe("2026-W51");
    // Midnight in Luanda is 23:00 UTC the day before.
    expect(week.start.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(week.end.toISOString()).toBe("2026-12-20T23:00:00.000Z");
  });

  it("turns at midnight in Luanda, not in UTC", () => {
    expect(weekOf(at("2026-12-20T22:59:59Z")).key).toBe("2026-W51");
    expect(weekOf(at("2026-12-20T23:00:00Z")).key).toBe("2026-W52");
  });

  it("gives the first days of January to the last week of the old year when ISO says so", () => {
    // 1 January 2027 is a Friday: it belongs to week 53 of 2026.
    expect(weekOf(at("2027-01-01T12:00:00Z")).key).toBe("2026-W53");
    expect(weekOf(at("2027-01-04T12:00:00Z")).key).toBe("2027-W01");
    // 31 December 2024 is a Tuesday in week 1 of 2025.
    expect(weekOf(at("2024-12-31T12:00:00Z")).key).toBe("2025-W01");
  });
});

describe("neighbours", () => {
  it("steps a week back and forth, across the year", () => {
    const week = weekOf(at("2027-01-05T12:00:00Z"));
    expect(previousWeek(week).key).toBe("2026-W53");
    expect(nextWeek(previousWeek(week)).key).toBe("2027-W01");
    expect(previousWeek(week).end.getTime()).toBe(week.start.getTime());
  });
});

describe("weekFromKey", () => {
  it("finds the week behind a key", () => {
    expect(weekFromKey("2026-W51")?.start.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(weekFromKey("2027-W01")?.start.toISOString()).toBe("2027-01-03T23:00:00.000Z");
    expect(weekFromKey("2026-W53")?.key).toBe("2026-W53");
  });

  it("refuses what is not a week", () => {
    expect(weekFromKey("2026-51")).toBeNull();
    expect(weekFromKey("2026-W00")).toBeNull();
    expect(weekFromKey("2026-W54")).toBeNull();
    // 2025 has only 52 weeks.
    expect(weekFromKey("2025-W53")).toBeNull();
    expect(weekFromKey("../admin")).toBeNull();
  });

  it("agrees with weekOf for every week of several years", () => {
    let week = weekOf(at("2024-01-01T12:00:00Z"));
    for (let i = 0; i < 330; i++) {
      expect(weekFromKey(week.key)?.start.getTime()).toBe(week.start.getTime());
      week = nextWeek(week);
    }
  });
});

describe("labels", () => {
  const week = weekOf(at("2026-12-17T10:00:00Z"));

  it("names the week and its first and last day", () => {
    expect(weekTitle(week)).toBe("Semana 51 de 2026");
    expect(weekDates(week)).toBe("14 de dezembro a 20 de dezembro de 2026");
  });

  it("says how long is left", () => {
    expect(timeLeft(week, at("2026-12-17T23:00:00Z"))).toBe("3 dias");
    expect(timeLeft(week, at("2026-12-19T23:30:00Z"))).toBe("23 horas");
    expect(timeLeft(week, at("2026-12-20T22:40:00Z"))).toBe("20 minutos");
    expect(timeLeft(week, at("2026-12-21T10:00:00Z"))).toBe("1 minuto");
  });
});

describe("monthKeyOf", () => {
  it("follows the Luanda calendar", () => {
    expect(monthKeyOf(at("2026-11-30T22:59:00Z"))).toBe("2026-11");
    expect(monthKeyOf(at("2026-11-30T23:00:00Z"))).toBe("2026-12");
  });
});
