import { describe, expect, it } from "vitest";

import { authErrorMessage, callbackErrorMessage, UNKNOWN_ERROR } from "@/features/auth/errors";

describe("authErrorMessage", () => {
  it("says the same for a wrong email and a wrong password", () => {
    expect(authErrorMessage("INVALID_PASSWORD")).toBe(
      authErrorMessage("INVALID_EMAIL_OR_PASSWORD"),
    );
  });

  it("falls back to a general message for a code it does not know", () => {
    expect(authErrorMessage("SOMETHING_NEW")).toBe(UNKNOWN_ERROR);
    expect(authErrorMessage(undefined)).toBe(UNKNOWN_ERROR);
  });
});

describe("callbackErrorMessage", () => {
  it("never shows the raw code, which comes from the address bar", () => {
    expect(callbackErrorMessage("<script>")).toBe("Não foi possível entrar. Tente outra vez.");
  });
});
