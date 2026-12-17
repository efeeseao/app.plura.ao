import { describe, expect, it } from "vitest";

import {
  durationLabel,
  featurePeriodSchema,
  featureRequestSchema,
  featureState,
  isOpen,
  requestRefusal,
  shuffled,
} from "@/features/featured/rules";

const now = new Date("2026-12-17T12:00:00Z");
const approved = (startsAt: string, endsAt: string) => ({
  status: "approved",
  startsAt: new Date(startsAt),
  endsAt: new Date(endsAt),
});

describe("featureRequestSchema", () => {
  it("accepts the periods offered and nothing else", () => {
    expect(featureRequestSchema.safeParse({ projectId: "p", days: "7", note: "" }).success).toBe(
      true,
    );
    expect(
      featureRequestSchema.safeParse({ projectId: "p", days: "30", note: " olá " }).data,
    ).toEqual({ projectId: "p", days: 30, note: "olá" });
    expect(featureRequestSchema.safeParse({ projectId: "p", days: "3", note: "" }).success).toBe(
      false,
    );
    expect(featureRequestSchema.safeParse({ projectId: "p", days: "", note: "" }).success).toBe(
      false,
    );
    expect(
      featureRequestSchema.safeParse({ projectId: "p", days: "7", note: "a".repeat(501) }).success,
    ).toBe(false);
  });
});

describe("featurePeriodSchema", () => {
  it("needs a real first day and between 1 and 365 days", () => {
    expect(featurePeriodSchema.safeParse({ startsOn: "2026-12-17", days: "10" }).success).toBe(
      true,
    );
    expect(featurePeriodSchema.safeParse({ startsOn: "17/12/2026", days: "10" }).success).toBe(
      false,
    );
    expect(featurePeriodSchema.safeParse({ startsOn: "2026-12-17", days: "0" }).success).toBe(
      false,
    );
    expect(featurePeriodSchema.safeParse({ startsOn: "2026-12-17", days: "366" }).success).toBe(
      false,
    );
    expect(featurePeriodSchema.safeParse({ startsOn: "2026-12-17", days: "1.5" }).success).toBe(
      false,
    );
  });
});

describe("featureState", () => {
  it("follows the request until it is decided", () => {
    expect(featureState({ status: "requested", startsAt: null, endsAt: null }, now)).toBe(
      "requested",
    );
    expect(featureState({ status: "rejected", startsAt: null, endsAt: null }, now)).toBe(
      "rejected",
    );
    expect(featureState({ status: "cancelled", startsAt: null, endsAt: null }, now)).toBe(
      "cancelled",
    );
  });
  it("then follows the dates", () => {
    expect(featureState(approved("2026-12-18T00:00:00Z", "2026-12-25T00:00:00Z"), now)).toBe(
      "scheduled",
    );
    expect(featureState(approved("2026-12-10T00:00:00Z", "2026-12-25T00:00:00Z"), now)).toBe(
      "running",
    );
    expect(featureState(approved("2026-12-01T00:00:00Z", "2026-12-17T12:00:00Z"), now)).toBe(
      "ended",
    );
  });
  it("never shows an approval that has no dates", () => {
    expect(featureState({ status: "approved", startsAt: null, endsAt: null }, now)).toBe(
      "cancelled",
    );
  });
});

describe("isOpen", () => {
  it("is true while a feature holds the project's place", () => {
    expect(["requested", "scheduled", "running"].every((s) => isOpen(s as "running"))).toBe(true);
    expect(["rejected", "cancelled", "ended"].some((s) => isOpen(s as "ended"))).toBe(false);
  });
});

describe("requestRefusal", () => {
  const published = { status: "published" };
  it("lets a published project with nothing open ask", () => {
    expect(requestRefusal(published, [], now)).toBeUndefined();
    expect(
      requestRefusal(
        published,
        [
          approved("2026-11-01T00:00:00Z", "2026-11-08T00:00:00Z"),
          { status: "rejected", startsAt: null, endsAt: null },
          { status: "cancelled", startsAt: null, endsAt: null },
        ],
        now,
      ),
    ).toBeUndefined();
  });
  it("refuses a project that is not public", () => {
    expect(requestRefusal({ status: "draft" }, [], now)).toMatch(/publicado/);
    expect(requestRefusal({ status: "hidden" }, [], now)).toMatch(/publicado/);
  });
  it("refuses a second request while one is open", () => {
    expect(
      requestRefusal(published, [{ status: "requested", startsAt: null, endsAt: null }], now),
    ).toMatch(/em análise/);
    expect(
      requestRefusal(published, [approved("2026-12-10T00:00:00Z", "2026-12-25T00:00:00Z")], now),
    ).toMatch(/já está em destaque/);
    expect(
      requestRefusal(published, [approved("2026-12-20T00:00:00Z", "2026-12-25T00:00:00Z")], now),
    ).toMatch(/agendado/);
  });
});

describe("durationLabel", () => {
  it("names the periods offered and counts the others in days", () => {
    expect(durationLabel(7)).toBe("1 semana");
    expect(durationLabel(30)).toBe("1 mês");
    expect(durationLabel(10)).toBe("10 dias");
    expect(durationLabel(1)).toBe("1 dia");
  });
});

describe("shuffled", () => {
  it("keeps every item, changes the order with the rolls and leaves the list given alone", () => {
    const items = ["a", "b", "c", "d"];
    expect(shuffled(items, () => 0.999)).toEqual(["a", "b", "c", "d"]);
    expect(shuffled(items, () => 0)).toEqual(["b", "c", "d", "a"]);
    expect([...shuffled(items, () => 0.5)].sort()).toEqual(["a", "b", "c", "d"]);
    expect(items).toEqual(["a", "b", "c", "d"]);
    expect(shuffled([], () => 0.3)).toEqual([]);
  });
});
