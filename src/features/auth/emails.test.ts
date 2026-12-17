import { describe, expect, it } from "vitest";

import {
  featureEndedEmail,
  featureReach,
  passwordResetEmail,
  verificationEmail,
} from "@/features/auth/emails";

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

describe("featureEndedEmail", () => {
  it("says the period ended, what it reached and where to ask again", () => {
    const email = featureEndedEmail(
      { email: "ana@exemplo.com", name: "Ana Paula" },
      {
        project: "Kitanda",
        views: 1240,
        clicks: 37,
        url: "https://plura.example/publicar/p1/destacar",
      },
    );

    expect(email.to).toBe("ana@exemplo.com");
    expect(email.subject).toBe("O destaque do projecto Kitanda terminou");
    expect(email.text).toContain("Olá, Ana.");
    expect(email.text).toContain("continua publicado");
    expect(email.text).toContain("37 clicaram para o abrir");
    expect(email.text).toContain("\nhttps://plura.example/publicar/p1/destacar");
  });
});

describe("featureReach", () => {
  it("counts people and clicks in words that agree in number", () => {
    expect(featureReach({ views: 1, clicks: 1 })).toBe(
      "1 pessoa viu o projecto nos espaços de destaque e 1 clicou para o abrir",
    );
    expect(featureReach({ views: 0, clicks: 0 })).toBe(
      "0 pessoas viram o projecto nos espaços de destaque e 0 clicaram para o abrir",
    );
    expect(featureReach({ views: 12, clicks: 3 })).toMatch(/^12 pessoas viram .* e 3 clicaram/);
  });
});
