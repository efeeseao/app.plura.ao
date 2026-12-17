import { describe, expect, it } from "vitest";

import { reasonLabel, reasonsFor, reportRefusal, reportSchema } from "@/features/reports/rules";

describe("reasonsFor", () => {
  it("offers each target only the reasons that fit it", () => {
    const project = reasonsFor("project").map((option) => option.value);
    const profile = reasonsFor("profile").map((option) => option.value);
    expect(project).toContain("broken-link");
    expect(project).not.toContain("impersonation");
    expect(profile).toContain("impersonation");
    expect(profile).not.toContain("no-tie");
  });

  it("names a reason, and shows an unknown one as it is", () => {
    expect(reasonLabel("misleading")).toBe("Enganoso ou falso");
    expect(reasonLabel("x")).toBe("x");
  });
});

describe("reportSchema", () => {
  const base = { targetType: "project", targetId: "p1" };

  it("accepts a reason that fits the target", () => {
    expect(reportSchema.safeParse({ ...base, reason: "broken-link" }).success).toBe(true);
    expect(reportSchema.safeParse({ ...base, reason: "spam", note: "  " }).data?.note).toBe(
      undefined,
    );
  });

  it("refuses a reason meant for another target, or none", () => {
    expect(reportSchema.safeParse({ ...base, reason: "impersonation" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, reason: "" }).success).toBe(false);
    expect(
      reportSchema.safeParse({ targetType: "comment", targetId: "c", reason: "spam" }).success,
    ).toBe(false);
  });

  it("asks for an explanation with the catch-all reason", () => {
    expect(reportSchema.safeParse({ ...base, reason: "other" }).success).toBe(false);
    expect(
      reportSchema.safeParse({ ...base, reason: "other", note: "Copia outro site." }).success,
    ).toBe(true);
  });

  it("limits the note", () => {
    expect(reportSchema.safeParse({ ...base, reason: "spam", note: "a".repeat(301) }).success).toBe(
      false,
    );
  });
});

describe("reportRefusal", () => {
  it("lets someone report what is public and not theirs", () => {
    expect(reportRefusal("ana", { visible: true, ownerIds: ["rui"] })).toBeUndefined();
  });

  it("refuses one's own project or profile, including as a credited creator", () => {
    expect(reportRefusal("ana", { visible: true, ownerIds: ["rui", "ana"] })).toMatch(/é seu/);
  });

  it("refuses what is gone or no longer public", () => {
    expect(reportRefusal("ana", null)).toMatch(/disponível/);
    expect(reportRefusal("ana", { visible: false, ownerIds: [] })).toMatch(/disponível/);
  });
});
