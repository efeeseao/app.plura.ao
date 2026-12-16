import { describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

const url = "postgresql://user:secret@example-pooler.neon.tech/plura?sslmode=require";

describe("parseEnv", () => {
  it("accepts a PostgreSQL connection string", () => {
    expect(parseEnv({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url });
  });

  it("keeps the direct connection when it is given", () => {
    expect(parseEnv({ DATABASE_URL: url, DIRECT_URL: url }).DIRECT_URL).toBe(url);
  });

  it("names the variable that is missing", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects a connection string for another kind of database", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://user:secret@host/db" })).toThrow(
      /DATABASE_URL: must start with postgresql:\/\//,
    );
  });

  it("does not put the rejected value, which may hold a password, in the message", () => {
    let message = "";
    try {
      parseEnv({ DATABASE_URL: "mysql://user:hunter2@host/db" });
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }

    expect(message).toContain("DATABASE_URL");
    expect(message).not.toContain("hunter2");
  });
});
