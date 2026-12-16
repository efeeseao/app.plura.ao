import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/profile/actions", () => ({ removeAvatar: vi.fn() }));
vi.mock("@/features/profile/uploadthing", () => ({ useUploadThing: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: vi.fn() }));

const { AVATAR_MAX_BYTES, avatarProblem } = await import("@/features/profile/avatar-uploader");

describe("avatarProblem", () => {
  it("accepts a small photo", () => {
    expect(avatarProblem({ type: "image/webp", size: 200_000 })).toBeUndefined();
  });

  it("refuses SVG, which can carry scripts", () => {
    expect(avatarProblem({ type: "image/svg+xml", size: 1_000 })).toMatch(/JPG, PNG ou WebP/);
  });

  it("refuses a file that is not an image", () => {
    expect(avatarProblem({ type: "application/pdf", size: 1_000 })).toBeDefined();
  });

  it("refuses a photo over the size limit", () => {
    expect(avatarProblem({ type: "image/png", size: AVATAR_MAX_BYTES + 1 })).toMatch(/2 MB/);
  });
});
