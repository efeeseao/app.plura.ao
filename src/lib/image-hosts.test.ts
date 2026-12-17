import { describe, expect, it } from "vitest";

import { canResize } from "@/lib/image-hosts";

describe("canResize", () => {
  it("accepts the upload storage and the sign-in providers", () => {
    expect(canResize("https://e7fnq2ti9i.ufs.sh/f/abc")).toBe(true);
    expect(canResize("https://utfs.io/f/abc")).toBe(true);
    expect(canResize("https://lh3.googleusercontent.com/a/abc=s96-c")).toBe(true);
    expect(canResize("https://avatars.githubusercontent.com/u/1?v=4")).toBe(true);
  });
  it("refuses any other host, even one that ends alike", () => {
    expect(canResize("https://example.com/a.png")).toBe(false);
    expect(canResize("https://evilufs.sh/a.png")).toBe(false);
    expect(canResize("https://ufs.sh.example.com/a.png")).toBe(false);
  });
  it("refuses what is not https or not an address", () => {
    expect(canResize("http://utfs.io/f/abc")).toBe(false);
    expect(canResize("/local.png")).toBe(false);
    expect(canResize("")).toBe(false);
  });
});
