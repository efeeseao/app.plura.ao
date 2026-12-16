import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/projects/actions", () => ({}));
vi.mock("@/features/profile/uploadthing", () => ({
  useUploadThing: vi.fn(),
  IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp"],
}));
vi.mock("next/navigation", () => ({ useRouter: vi.fn() }));

const { imagesProblem } = await import("@/features/projects/image-uploaders");

const MB = 1024 * 1024;
const png = { type: "image/png", size: MB };

describe("imagesProblem", () => {
  it("accepts images that fit", () => {
    expect(imagesProblem([png, png], { maxBytes: 4 * MB, room: 3 })).toBeUndefined();
  });

  it("refuses more images than the gallery has room for", () => {
    expect(imagesProblem([png, png], { maxBytes: 4 * MB, room: 1 })).toMatch(/mais 1 imagem/);
    expect(imagesProblem([png], { maxBytes: 4 * MB, room: 0 })).toMatch(/já tem 10/);
  });

  it("refuses SVG, which can carry scripts", () => {
    expect(
      imagesProblem([{ type: "image/svg+xml", size: 100 }], { maxBytes: 4 * MB, room: 5 }),
    ).toMatch(/JPG, PNG ou WebP/);
  });

  it("refuses an image over the size limit", () => {
    expect(imagesProblem([{ ...png, size: 5 * MB }], { maxBytes: 4 * MB, room: 5 })).toMatch(
      /4 MB/,
    );
  });
});
