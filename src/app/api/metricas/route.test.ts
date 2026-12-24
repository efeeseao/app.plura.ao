import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/metricas/route";

const { recordSiteVisit, getCurrentUser } = vi.hoisted(() => ({
  recordSiteVisit: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: () =>
    new Headers({
      host: "plura.example",
      origin: "https://plura.example",
      "sec-fetch-site": "same-origin",
      "user-agent": "Mozilla/5.0 Example browser",
    }),
}));
vi.mock("@/features/auth/limiter", () => ({
  clientIp: () => Promise.resolve("192.0.2.1"),
  limitReached: () => Promise.resolve(undefined),
}));
vi.mock("@/features/metrics/store", () => ({ recordSiteVisit }));
vi.mock("@/lib/session", () => ({ getCurrentUser }));

beforeEach(() => {
  vi.resetAllMocks();
  getCurrentUser.mockResolvedValue(null);
});

describe("metrics request body", () => {
  it("accepts a regular site beacon", async () => {
    const request = new Request("https://plura.example/api/metricas", {
      method: "POST",
      body: JSON.stringify({ kind: "site-visit" }),
    });
    expect((await POST(request)).status).toBe(204);
    expect(recordSiteVisit).toHaveBeenCalledWith(
      expect.objectContaining({ visitor: { ip: "192.0.2.1" } }),
    );
  });

  it("discards a beacon over the byte limit before reading the session", async () => {
    const request = new Request("https://plura.example/api/metricas", {
      method: "POST",
      body: JSON.stringify({ kind: "site-visit", from: "á".repeat(2100) }),
    });
    expect((await POST(request)).status).toBe(204);
    expect(getCurrentUser).not.toHaveBeenCalled();
    expect(recordSiteVisit).not.toHaveBeenCalled();
  });
});
