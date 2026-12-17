import { describe, expect, it } from "vitest";

import {
  countdownParts,
  fromLuandaInput,
  isBeforeLaunch,
  luandaLabel,
  OPEN_NOW,
  parseMoment,
  resolveLaunch,
  toLuandaInput,
} from "@/features/launch/rules";
import { parseAddresses, waitlistSchema } from "@/features/launch/schema";

describe("parseMoment", () => {
  it("reads a moment and refuses anything else", () => {
    expect(parseMoment("2027-01-15T08:00:00Z")?.toISOString()).toBe("2027-01-15T08:00:00.000Z");
    expect(parseMoment("amanhã")).toBeNull();
    expect(parseMoment("")).toBeNull();
    expect(parseMoment(undefined)).toBeNull();
  });
});

describe("resolveLaunch", () => {
  const env = "2027-01-15T08:00:00Z";
  it("is open when nothing says otherwise", () => {
    expect(resolveLaunch(undefined, undefined)).toBeNull();
  });
  it("uses the environment until the team sets a date", () => {
    expect(resolveLaunch(undefined, env)?.toISOString()).toBe("2027-01-15T08:00:00.000Z");
  });
  it("lets the team's date win over the environment", () => {
    expect(resolveLaunch("2027-02-01T08:00:00Z", env)?.toISOString()).toBe(
      "2027-02-01T08:00:00.000Z",
    );
  });
  it("lets the team open ahead of the environment's date", () => {
    expect(resolveLaunch(OPEN_NOW, env)).toBeNull();
  });
  it("falls back to the environment when the setting is unreadable", () => {
    expect(resolveLaunch("nonsense", env)?.toISOString()).toBe("2027-01-15T08:00:00.000Z");
  });
});

describe("isBeforeLaunch", () => {
  const launch = new Date("2027-01-15T08:00:00Z");
  it("is closed until the very moment, and open from it", () => {
    expect(isBeforeLaunch(launch, new Date("2027-01-15T07:59:59.999Z"))).toBe(true);
    expect(isBeforeLaunch(launch, launch)).toBe(false);
    expect(isBeforeLaunch(launch, new Date("2027-01-16T00:00:00Z"))).toBe(false);
  });
  it("is open when there is no date", () => {
    expect(isBeforeLaunch(null, new Date())).toBe(false);
  });
});

describe("countdownParts", () => {
  it("splits what is left", () => {
    const left = ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000 + 999;
    expect(countdownParts(left)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
  });
  it("never goes below zero", () => {
    expect(countdownParts(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});

describe("Luanda time", () => {
  it("reads a field as Luanda time, one hour ahead of UTC", () => {
    expect(fromLuandaInput("2027-01-15T09:00")?.toISOString()).toBe("2027-01-15T08:00:00.000Z");
    expect(fromLuandaInput("2027-07-15T00:30")?.toISOString()).toBe("2027-07-14T23:30:00.000Z");
  });
  it("refuses what a field would not give", () => {
    expect(fromLuandaInput("15/01/2027 09:00")).toBeNull();
    expect(fromLuandaInput("2027-13-45T09:00")).toBeNull();
    expect(fromLuandaInput("")).toBeNull();
  });
  it("writes a moment back as the field takes it", () => {
    const date = new Date("2027-01-15T08:00:00Z");
    expect(toLuandaInput(date)).toBe("2027-01-15T09:00");
    expect(fromLuandaInput(toLuandaInput(date))?.getTime()).toBe(date.getTime());
  });
  it("says the moment in words", () => {
    expect(luandaLabel(new Date("2027-01-15T08:00:00Z"))).toMatch(/15 de janeiro de 2027.*09:00/);
  });
});

describe("parseAddresses", () => {
  it("reads addresses however they are separated, tidied and without repeats", () => {
    const { valid, invalid } = parseAddresses(
      "Ana@Example.com, rui@example.com;\n  ana@example.com\tzita@example.co.ao",
    );
    expect(valid).toEqual(["ana@example.com", "rui@example.com", "zita@example.co.ao"]);
    expect(invalid).toEqual([]);
  });
  it("sets apart what is not an address", () => {
    const { valid, invalid } = parseAddresses("ana@example.com\nrui\n@example.com");
    expect(valid).toEqual(["ana@example.com"]);
    expect(invalid).toEqual(["rui", "@example.com"]);
  });
  it("finds nothing in an empty text", () => {
    expect(parseAddresses(" \n ")).toEqual({ valid: [], invalid: [] });
  });
});

describe("waitlistSchema", () => {
  it("tidies the address", () => {
    expect(waitlistSchema.parse({ email: "  Ana@Example.COM " })).toEqual({
      email: "ana@example.com",
    });
  });
  it("refuses what is not an address, or is too long", () => {
    expect(waitlistSchema.safeParse({ email: "ana" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ email: "" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ email: `${"a".repeat(250)}@example.com` }).success).toBe(
      false,
    );
  });
});
