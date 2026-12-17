import { describe, expect, it } from "vitest";

import { limitKeys, limits, tooManyAttemptsMessage } from "@/features/auth/limits";

describe("limitKeys", () => {
  it("counts a sign-in per address, per email and per pair of both", () => {
    const keys = limitKeys("sign-in", { email: "ana@exemplo.com", ip: "203.0.113.7" });

    expect(keys.map((entry) => entry.key)).toEqual([
      "sign-in:ip:203.0.113.7",
      "sign-in:email:ana@exemplo.com",
      "sign-in:pair:ana@exemplo.com:203.0.113.7",
    ]);
  });

  it("still limits per email when the address is not known", () => {
    const keys = limitKeys("sign-in", { email: "ana@exemplo.com", ip: null });

    expect(keys).toEqual([{ key: "sign-in:email:ana@exemplo.com", rule: limits["sign-in"].email }]);
  });

  it("keeps the counters of different actions apart", () => {
    const signUp = limitKeys("sign-up", { email: "ana@exemplo.com", ip: "203.0.113.7" });
    const reset = limitKeys("request-reset", { email: "ana@exemplo.com", ip: "203.0.113.7" });

    expect(signUp.map((entry) => entry.key)).not.toEqual(reset.map((entry) => entry.key));
  });

  it("limits how many emails one address can receive per hour", () => {
    expect(limits["request-reset"].email?.max).toBeLessThanOrEqual(5);
    expect(limits["sign-up"].email?.max).toBeLessThanOrEqual(5);
  });
});

describe("tooManyAttemptsMessage", () => {
  it.each([
    [1, "1 minuto"],
    [60, "1 minuto"],
    [61, "2 minutos"],
    [899, "15 minutos"],
  ])("rounds %i seconds up to %s", (seconds, wait) => {
    expect(tooManyAttemptsMessage(seconds)).toBe(
      `Demasiadas tentativas. Tente outra vez daqui a ${wait}.`,
    );
  });
});
