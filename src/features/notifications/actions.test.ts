import { beforeEach, describe, expect, it, vi } from "vitest";

import { openNotification } from "@/features/notifications/actions";

const { findNotification, findProfile, markRead } = vi.hoisted(() => ({
  findNotification: vi.fn(),
  findProfile: vi.fn(),
  markRead: vi.fn(),
}));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (href: string) => {
    throw new Error(href);
  },
}));
vi.mock("@/lib/session", () => ({ getCurrentUser: () => Promise.resolve({ id: "recipient" }) }));
vi.mock("@/lib/db", () => ({
  db: () => ({
    notification: { findFirst: findNotification, updateMany: markRead },
    profile: { findUnique: findProfile },
  }),
}));

beforeEach(() => vi.resetAllMocks());

describe("openNotification", () => {
  it.each(["/@nome_antigo", "/definicoes/perfil"])(
    "opens the recipient's current profile from %s",
    async (href) => {
      findNotification.mockResolvedValue({ href, kind: "team", readAt: null });
      findProfile.mockResolvedValue({ username: "nome_actual" });

      await expect(openNotification("notice")).rejects.toThrow("/@nome_actual");
      expect(findNotification).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "notice", userId: "recipient" } }),
      );
      expect(findProfile).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "recipient" } }),
      );
      expect(markRead).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "notice", userId: "recipient" },
          data: { readAt: expect.any(Date) as Date },
        }),
      );
    },
  );

  it("opens profile settings when the recipient has no profile", async () => {
    findNotification.mockResolvedValue({ href: "/@nome_antigo", kind: "team", readAt: new Date() });
    findProfile.mockResolvedValue(null);

    await expect(openNotification("notice")).rejects.toThrow("/definicoes/perfil");
    expect(markRead).not.toHaveBeenCalled();
  });

  it("keeps other notification destinations", async () => {
    findNotification.mockResolvedValue({
      href: "/projectos/cartao-sos#anuncios",
      kind: "announcement",
      readAt: new Date(),
    });

    await expect(openNotification("notice")).rejects.toThrow("/projectos/cartao-sos#anuncios");
    expect(findProfile).not.toHaveBeenCalled();
  });

  it("returns to the list when the notification does not belong to the current person", async () => {
    findNotification.mockResolvedValue(null);

    await expect(openNotification("notice")).rejects.toThrow("/notificacoes");
    expect(markRead).not.toHaveBeenCalled();
  });
});
