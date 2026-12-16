import { describe, expect, it } from "vitest";

import { passwordResetEmail, verificationEmail } from "@/features/auth/emails";

const url = "https://plura.example/api/auth/verify-email?token=abc";

describe("verificationEmail", () => {
  it("goes to the user, greets by first name and carries the link on its own line", () => {
    const email = verificationEmail({ email: "ana@exemplo.com", name: "Ana Paula" }, url);

    expect(email.to).toBe("ana@exemplo.com");
    expect(email.text).toContain("Olá, Ana.");
    expect(email.text.split("\n")).toContain(url);
  });

  it("greets plainly when there is no name", () => {
    expect(verificationEmail({ email: "ana@exemplo.com", name: " " }, url).text).toMatch(/^Olá\./);
  });
});

describe("passwordResetEmail", () => {
  it("says that ignoring it changes nothing", () => {
    expect(passwordResetEmail({ email: "ana@exemplo.com" }, url).text).toContain(
      "a sua palavra-passe não muda",
    );
  });
});
