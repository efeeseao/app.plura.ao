import { describe, expect, it } from "vitest";

import { parseHttpsUrl } from "@/lib/urls";

describe("parseHttpsUrl", () => {
  it("writes out a pasted address in full", () => {
    expect(parseHttpsUrl("exemplo.com/produto")).toBe("https://exemplo.com/produto");
    expect(parseHttpsUrl(" https://exemplo.com ")).toBe("https://exemplo.com/");
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,x",
    "http://exemplo.com",
    "ftp://exemplo.com",
    "https://localhost",
    "https://ana:segredo@exemplo.com",
    "",
    "https://" + "a".repeat(300) + ".com",
  ])("refuses %s", (value) => {
    expect(parseHttpsUrl(value)).toBeNull();
  });

  it("keeps to the given sites, with or without www", () => {
    const hosts = ["youtube.com"];
    expect(parseHttpsUrl("https://www.youtube.com/watch?v=1", hosts)).not.toBeNull();
    expect(parseHttpsUrl("https://youtube.com.evil.example/", hosts)).toBeNull();
    expect(parseHttpsUrl("https://evil.example/youtube.com", hosts)).toBeNull();
  });
});
