import { describe, expect, it } from "vitest";

import {
  MIN_PASSWORD_LENGTH,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/features/auth/schemas";

const password = "x".repeat(MIN_PASSWORD_LENGTH);

describe("signUpSchema", () => {
  it("trims the name and normalises the email", () => {
    expect(
      signUpSchema.parse({ name: "  Ana Paula ", email: "  Ana@Exemplo.COM ", password }),
    ).toEqual({ name: "Ana Paula", email: "ana@exemplo.com", password });
  });

  it("explains each field that is wrong", () => {
    const result = signUpSchema.safeParse({ name: "", email: "ana", password: "curta" });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      "name",
      "email",
      "password",
    ]);
  });

  it("does not trim the password", () => {
    const spaced = ` ${password} `;
    expect(
      signUpSchema.parse({ name: "Ana", email: "ana@exemplo.com", password: spaced }).password,
    ).toBe(spaced);
  });
});

describe("signInSchema", () => {
  it("accepts a password shorter than today's minimum, so old ones still work", () => {
    expect(signInSchema.safeParse({ email: "ana@exemplo.com", password: "abc" }).success).toBe(
      true,
    );
  });
});

describe("resetPasswordSchema", () => {
  it("needs a token", () => {
    expect(resetPasswordSchema.safeParse({ token: "", password }).success).toBe(false);
  });
});
