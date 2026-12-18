import { beforeEach, expect, it, vi } from "vitest";

import { applyRating } from "@/features/ratings/store";

const tx = vi.hoisted(() => ({
  $executeRaw: vi.fn(),
  $queryRaw: vi.fn(),
  project: { findUnique: vi.fn() },
  projectRating: { findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
  notification: { create: vi.fn() },
}));

vi.mock("@/lib/db", () => ({
  db: () => ({
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
  }),
  patientTransaction: {},
}));

beforeEach(() => {
  vi.resetAllMocks();
  tx.project.findUnique.mockResolvedValue({
    status: "published",
    ownerId: "owner",
    name: "O projecto",
    slug: "o-projecto",
    credits: [],
  });
  tx.$queryRaw.mockResolvedValue([{ projectId: "project", average: 4, count: 1 }]);
});

it("stores the comment and notifies only the owner without copying the comment into the notice", async () => {
  await expect(applyRating("reader", "project", 4, "Comentário privado")).resolves.toEqual({
    ok: true,
    summary: { average: 4, count: 1 },
  });
  expect(tx.projectRating.upsert).toHaveBeenCalledWith({
    where: { projectId_userId: { projectId: "project", userId: "reader" } },
    create: { projectId: "project", userId: "reader", stars: 4, comment: "Comentário privado" },
    update: { stars: 4, comment: "Comentário privado" },
  });
  expect(tx.notification.create).toHaveBeenCalledExactlyOnceWith({
    data: {
      userId: "owner",
      kind: "rating-comment",
      text: "O projecto O projecto recebeu um comentário numa avaliação.",
      href: "/projectos/o-projecto#comentarios-avaliacoes",
    },
  });
});

it("does not send another notice when the comment is unchanged or removed", async () => {
  tx.projectRating.findUnique.mockResolvedValue({ comment: "Comentário privado" });

  await applyRating("reader", "project", 5, "Comentário privado");
  await applyRating("reader", "project", 5, "");
  await applyRating("reader", "project", null);

  expect(tx.notification.create).not.toHaveBeenCalled();
  expect(tx.projectRating.upsert).toHaveBeenLastCalledWith(
    expect.objectContaining({ update: { stars: 5, comment: null } }),
  );
  expect(tx.projectRating.deleteMany).toHaveBeenCalledExactlyOnceWith({
    where: { projectId: "project", userId: "reader" },
  });
});
