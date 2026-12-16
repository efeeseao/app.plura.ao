import { describe, expect, it } from "vitest";

import {
  isReservedUsername,
  usernameCandidates,
  usernameFromName,
  usernameLockedUntil,
  usernameSchema,
} from "@/features/profile/username";

describe("usernameSchema", () => {
  it.each(["ana", "ana_paula", "dev2026", "a1b"])("accepts %s", (value) => {
    expect(usernameSchema.parse(value)).toBe(value);
  });

  it("lowers the case and trims, so one person has one address", () => {
    expect(usernameSchema.parse("  AnaPaula ")).toBe("anapaula");
  });

  it.each([
    ["ab", "too short"],
    ["a".repeat(31), "too long"],
    ["_ana", "starts with an underscore"],
    ["ana_", "ends with an underscore"],
    ["ana paula", "has a space"],
    ["ana.paula", "has a dot"],
    ["joão", "has an accent"],
    ["ana/../admin", "has a slash"],
    ["<script>", "has markup"],
  ])("refuses %s (%s)", (value) => {
    expect(usernameSchema.safeParse(value).success).toBe(false);
  });

  it.each(["admin", "Plura", "definicoes", "entrar", "api", "suporte"])(
    "refuses the reserved name %s",
    (value) => {
      expect(isReservedUsername(value)).toBe(true);
      expect(usernameSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("usernameFromName", () => {
  it.each([
    ["Ana Paula dos Santos", "anapauladossantos"],
    ["João Conceição", "joaoconceicao"],
    ["  Zé  ", "membro"],
    ["Admin", "membro"],
    ["李小龙", "membro"],
    ["Maria-José O'Neil", "mariajoseoneil"],
  ])("turns %s into %s", (name, username) => {
    expect(usernameFromName(name)).toBe(username);
  });

  it("always suggests names the rules accept", () => {
    for (const candidate of usernameCandidates("Ana Paula Francisca dos Santos e Silva")) {
      expect(usernameSchema.safeParse(candidate).success).toBe(true);
    }
  });

  it("tries the plain name first, then numbered ones", () => {
    const [first, ...rest] = usernameCandidates("Ana Paula");
    expect(first).toBe("anapaula");
    expect(rest).toHaveLength(5);
    expect(rest.every((candidate) => /^anapaula\d+$/.test(candidate))).toBe(true);
  });
});

describe("usernameLockedUntil", () => {
  const now = new Date("2026-12-16T12:00:00Z");

  it("is free when the username never changed", () => {
    expect(usernameLockedUntil(null, now)).toBeNull();
  });

  it("locks for 30 days after a change", () => {
    const changed = new Date("2026-12-01T12:00:00Z");
    expect(usernameLockedUntil(changed, now)).toEqual(new Date("2026-12-31T12:00:00Z"));
  });

  it("frees up once the 30 days have passed", () => {
    expect(usernameLockedUntil(new Date("2026-11-01T12:00:00Z"), now)).toBeNull();
  });
});
