import { describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

const url = "postgresql://user:secret@example-pooler.neon.tech/plura?sslmode=require";

/** The smallest environment the app accepts. */
const base = {
  DATABASE_URL: url,
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3100",
};

describe("parseEnv", () => {
  it("accepts the required variables alone", () => {
    expect(parseEnv(base)).toEqual(base);
  });

  it("keeps the direct connection when it is given", () => {
    expect(parseEnv({ ...base, DIRECT_URL: url }).DIRECT_URL).toBe(url);
  });

  it("names every variable that is missing", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL.*BETTER_AUTH_SECRET.*BETTER_AUTH_URL/);
  });

  it("rejects a connection string for another kind of database", () => {
    expect(() => parseEnv({ ...base, DATABASE_URL: "mysql://user:secret@host/db" })).toThrow(
      /DATABASE_URL: must start with postgresql:\/\//,
    );
  });

  it("does not put the rejected value, which may hold a password, in the message", () => {
    let message = "";
    try {
      parseEnv({ ...base, DATABASE_URL: "mysql://user:hunter2@host/db" });
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }

    expect(message).toContain("DATABASE_URL");
    expect(message).not.toContain("hunter2");
  });

  it("rejects a secret that is too short to be safe", () => {
    expect(() => parseEnv({ ...base, BETTER_AUTH_SECRET: "short" })).toThrow(
      /BETTER_AUTH_SECRET: must have at least 32 characters/,
    );
  });

  it("treats a variable left empty in .env as not set", () => {
    expect(parseEnv({ ...base, RESEND_API_KEY: "", GOOGLE_CLIENT_ID: "" })).toEqual(base);
  });

  it("takes the proxy's IP header as a lower-case header name", () => {
    expect(parseEnv({ ...base, CLIENT_IP_HEADER: "x-forwarded-for" }).CLIENT_IP_HEADER).toBe(
      "x-forwarded-for",
    );
    expect(() => parseEnv({ ...base, CLIENT_IP_HEADER: "X Forwarded For" })).toThrow(
      /CLIENT_IP_HEADER/,
    );
  });

  it.each([
    [
      { GOOGLE_CLIENT_ID: "id" },
      /GOOGLE_CLIENT_SECRET: must be set together with GOOGLE_CLIENT_ID/,
    ],
    [
      { GITHUB_CLIENT_SECRET: "s" },
      /GITHUB_CLIENT_ID: must be set together with GITHUB_CLIENT_SECRET/,
    ],
    [{ RESEND_API_KEY: "re_1" }, /EMAIL_FROM: must be set together with RESEND_API_KEY/],
  ])("rejects half of a pair: %o", (extra, message) => {
    expect(() => parseEnv({ ...base, ...extra })).toThrow(message);
  });
});
