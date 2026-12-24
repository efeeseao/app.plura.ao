import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/project-media/[key]/route";

const { findFirst, currentUser, signedUrl } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  currentUser: vi.fn(),
  signedUrl: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db: () => ({ project: { findFirst } }) }));
vi.mock("@/lib/env", () => ({ env: () => ({ UPLOADTHING_TOKEN: "test" }) }));
vi.mock("@/lib/session", () => ({ getCurrentUser: currentUser }));
vi.mock("uploadthing/server", () => ({
  UTApi: class {
    generateSignedURL = signedUrl;
  },
}));

function openMedia() {
  const key = "image-key";
  return GET(new Request(`https://plura.example/api/project-media/${key}`), {
    params: Promise.resolve({ key }),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  signedUrl.mockResolvedValue({ ufsUrl: "https://uploads.example/image-key?signature=test" });
});

describe("project media access", () => {
  it("issues no signed URL to a visitor for a draft", async () => {
    findFirst.mockResolvedValue({ status: "draft", ownerId: "owner" });
    currentUser.mockResolvedValue({ id: "other", role: "user" });
    expect((await openMedia()).status).toBe(404);
    expect(signedUrl).not.toHaveBeenCalled();
  });

  it("allows the owner to preview a draft without caching the signed redirect", async () => {
    findFirst.mockResolvedValue({ status: "draft", ownerId: "owner" });
    currentUser.mockResolvedValue({ id: "owner", role: "user" });
    const response = await openMedia();
    expect(response.status).toBe(307);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(signedUrl).toHaveBeenCalledWith("image-key", { expiresIn: 60 });
  });

  it("allows visitors to see images of published projects", async () => {
    findFirst.mockResolvedValue({ status: "published", ownerId: "owner" });
    expect((await openMedia()).status).toBe(307);
    expect(currentUser).not.toHaveBeenCalled();
  });
});
