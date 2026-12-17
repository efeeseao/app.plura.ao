import { describe, expect, it } from "vitest";

import { LEGAL_CONTACT, LEGAL_UPDATED, legalDate, sectionId } from "@/features/legal/legal";

describe("legalDate", () => {
  it("writes the date in words", () => {
    expect(legalDate("2026-12-17")).toBe("17 de Dezembro de 2026");
    expect(legalDate("2027-03-01")).toBe("1 de Março de 2027");
  });
  it("gives back what it cannot read", () => {
    expect(legalDate("amanhã")).toBe("amanhã");
    expect(legalDate("2026-13-01")).toBe("2026-13-01");
  });
  it("reads the date the texts carry", () => {
    expect(legalDate(LEGAL_UPDATED)).not.toBe(LEGAL_UPDATED);
  });
});

describe("sectionId", () => {
  it("turns a title into an address fragment", () => {
    expect(sectionId("Os seus direitos")).toBe("os-seus-direitos");
    expect(sectionId("Onde ficam os dados, e com quem")).toBe("onde-ficam-os-dados-e-com-quem");
    expect(sectionId("Alterações")).toBe("alteracoes");
  });
});

describe("LEGAL_CONTACT", () => {
  it("is an address", () => {
    expect(LEGAL_CONTACT).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/);
  });
});
