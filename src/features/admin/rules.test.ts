import { describe, expect, it } from "vitest";

import {
  accountAgeAt,
  actionLabel,
  needsReview,
  reasonSchema,
  roleLabel,
  roleSchema,
  sanctionRefusal,
} from "@/features/admin/rules";

const person = { id: "rui", role: "user", bannedAt: null };

describe("reasonSchema", () => {
  it("asks for a reason that says something", () => {
    expect(reasonSchema.safeParse("").success).toBe(false);
    expect(reasonSchema.safeParse("   spam   ").success).toBe(false);
    expect(reasonSchema.safeParse("Publicidade a um casino, sem relação.").success).toBe(true);
    expect(reasonSchema.safeParse("a".repeat(501)).success).toBe(false);
  });
});

describe("roleSchema", () => {
  it("accepts only the three roles", () => {
    expect(roleSchema.safeParse("moderator").success).toBe(true);
    expect(roleSchema.safeParse("owner").success).toBe(false);
    expect(roleLabel("admin")).toBe("Administrador");
    expect(roleLabel("anything")).toBe("Membro");
  });
});

describe("sanctionRefusal", () => {
  it("lets an administrator act on someone else", () => {
    expect(sanctionRefusal("ana", person, 1)).toBeUndefined();
    expect(sanctionRefusal("ana", { ...person, role: "admin" }, 2)).toBeUndefined();
  });

  it("refuses acting on oneself", () => {
    expect(sanctionRefusal("rui", person, 3)).toMatch(/própria conta/);
  });

  it("refuses the only administrator, so the area is never left without one", () => {
    expect(sanctionRefusal("ana", { ...person, role: "admin" }, 1)).toMatch(/única conta/);
  });

  it("refuses an account that is gone or already banned", () => {
    expect(sanctionRefusal("ana", null, 2)).toMatch(/já não existe/);
    expect(sanctionRefusal("ana", { ...person, bannedAt: new Date() }, 2)).toMatch(/banida/);
  });
});

describe("needsReview", () => {
  it("sends a project to the team only with the switch on and an owner not yet trusted", () => {
    expect(needsReview(true, false)).toBe(true);
    expect(needsReview(true, true)).toBe(false);
    expect(needsReview(false, false)).toBe(false);
  });
});

describe("accountAgeAt", () => {
  const created = new Date("2026-12-01T10:00:00Z");

  it("flags a vote cast on the day the account was made", () => {
    expect(accountAgeAt(created, new Date("2026-12-01T10:05:00Z"))).toEqual({
      label: "menos de 1 dia",
      young: true,
    });
  });

  it("counts whole days after that", () => {
    expect(accountAgeAt(created, new Date("2026-12-02T11:00:00Z")).label).toBe("1 dia");
    expect(accountAgeAt(created, new Date("2026-12-13T11:00:00Z"))).toEqual({
      label: "12 dias",
      young: false,
    });
  });
});

describe("actionLabel", () => {
  it("reads a recorded action in words, and shows an unknown one as it is", () => {
    expect(actionLabel("user.banned")).toBe("Baniu a conta");
    expect(actionLabel("something.new")).toBe("something.new");
  });
});
