import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectVotes } from "@/features/admin/project-votes";

const { projectVotes } = vi.hoisted(() => ({ projectVotes: vi.fn() }));

vi.mock("@/features/admin/queries", () => ({ projectVotes }));
vi.mock("@/features/admin/actions", () => ({ setVoteValidity: vi.fn() }));
vi.mock("@/lib/session", () => ({ requireStaff: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

beforeEach(() => {
  projectVotes.mockReset();
  projectVotes.mockResolvedValue(null);
});

describe("ProjectVotes route parameters", () => {
  const id = "cmxqlqjsk000atdlw0gbnx5c9";

  it.each(["", "(.)", "(.)".repeat(18)])(
    "looks up the project when the intercepted route prefixes the ID with %j",
    async (prefix) => {
      await expect(
        ProjectVotes({ params: Promise.resolve({ id: prefix + id }), intercepted: true }),
      ).rejects.toThrow("not found");
      expect(projectVotes).toHaveBeenCalledWith(id);
    },
  );

  it("uses the exact ID on a direct visit", async () => {
    await expect(ProjectVotes({ params: Promise.resolve({ id }) })).rejects.toThrow("not found");
    expect(projectVotes).toHaveBeenCalledWith(id);
  });

  it.each(["(.)", "x".repeat(65)])("rejects the invalid intercepted ID %j", async (id) => {
    await expect(
      ProjectVotes({ params: Promise.resolve({ id }), intercepted: true }),
    ).rejects.toThrow("not found");
    expect(projectVotes).not.toHaveBeenCalled();
  });
});
