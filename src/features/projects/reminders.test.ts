import { beforeEach, describe, expect, it, vi } from "vitest";

import { projectNeedsReview } from "@/features/projects/freshness";
import { remindProjectOwners } from "@/features/projects/reminders";

const { findMany, updateMany, create } = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  create: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: () => ({
    project: { findMany },
    $transaction: (
      callback: (tx: {
        project: { updateMany: typeof updateMany };
        notification: { create: typeof create };
      }) => Promise<boolean>,
    ) => callback({ project: { updateMany }, notification: { create } }),
  }),
  patientTransaction: {},
}));

const now = new Date("2026-12-18T12:00Z");
const cutoff = new Date("2026-09-19T12:00Z");

beforeEach(() => {
  findMany.mockReset();
  updateMany.mockReset();
  create.mockReset();
});

describe("project review reminders", () => {
  it("uses the publication date for older projects until the owner updates or confirms the details", () => {
    const project = { status: "published", publishedAt: cutoff, detailsCheckedAt: null };

    expect(projectNeedsReview(project, now)).toBe(true);
    expect(projectNeedsReview({ ...project, detailsCheckedAt: now }, now)).toBe(false);
    expect(projectNeedsReview({ ...project, status: "hidden" }, now)).toBe(false);
  });

  it("only notifies the owner when it can claim the stale project", async () => {
    findMany.mockResolvedValue([
      { id: "first", ownerId: "owner", name: "Primeiro" },
      { id: "second", ownerId: "other-owner", name: "Segundo" },
    ]);
    updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });

    await expect(remindProjectOwners(now)).resolves.toBe(1);

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "second",
        ownerId: "other-owner",
        status: "published",
        detailsReminderAt: null,
        owner: { bannedAt: null, hiddenAt: null },
        OR: [
          { detailsCheckedAt: { lte: cutoff } },
          { detailsCheckedAt: null, publishedAt: { lte: cutoff } },
        ],
      },
      data: { detailsReminderAt: now },
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      data: {
        userId: "other-owner",
        kind: "project-reminder",
        text: "Os dados do projecto Segundo ainda estão actualizados? Confirme-os ou faça as alterações necessárias.",
        href: "/publicar/second#confirmar-dados",
      },
    });
  });
});
