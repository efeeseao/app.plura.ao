import { describe, expect, it } from "vitest";

import {
  bellBadge,
  bellLabel,
  commentText,
  kindOf,
  reportText,
  safeHref,
  timeAgo,
  voteText,
} from "@/features/notifications/rules";

describe("texts", () => {
  it("counts supports in the singular and the plural", () => {
    expect(voteText(1, "Kitanda")).toBe("O projecto Kitanda recebeu 1 novo apoio.");
    expect(voteText(4, "Kitanda")).toBe("O projecto Kitanda recebeu 4 novos apoios.");
  });

  it("counts reports", () => {
    expect(reportText(1, "Kitanda")).toBe("Um comentário em Kitanda foi denunciado.");
    expect(reportText(3, "Kitanda")).toBe("Um comentário em Kitanda foi denunciado 3 vezes.");
  });

  it("tells a comment from a reply", () => {
    expect(commentText("comment", "Ana", "Kitanda")).toBe("Ana comentou o projecto Kitanda.");
    expect(commentText("reply", "Ana", "Kitanda")).toBe(
      "Ana respondeu ao seu comentário em Kitanda.",
    );
  });
});

describe("the bell", () => {
  it("shows nothing when all is read, and caps at nine", () => {
    expect(bellBadge(0)).toBeNull();
    expect(bellBadge(-2)).toBeNull();
    expect(bellBadge(9)).toBe("9");
    expect(bellBadge(10)).toBe("9+");
  });

  it("says how many are unread", () => {
    expect(bellLabel(0)).toBe("Notificações");
    expect(bellLabel(1)).toBe("Notificações, 1 por ler");
    expect(bellLabel(12)).toBe("Notificações, 12 por ler");
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  const ago = (ms: number) => timeAgo(new Date(now.getTime() - ms), now);

  it("goes from now to minutes, hours and days", () => {
    expect(ago(20_000)).toBe("agora");
    expect(ago(5 * 60_000)).toBe("há 5 min");
    expect(ago(3 * 3_600_000)).toBe("há 3 h");
    expect(ago(26 * 3_600_000)).toBe("há 1 dia");
    expect(ago(3 * 86_400_000)).toBe("há 3 dias");
  });

  it("gives the date after a week", () => {
    expect(ago(10 * 86_400_000)).toBe("7 de dezembro de 2026");
  });
});

describe("safeHref", () => {
  it("follows only addresses inside the site", () => {
    expect(safeHref("/projectos/kitanda#comentarios")).toBe("/projectos/kitanda#comentarios");
    expect(safeHref("https://example.com")).toBe("/notificacoes");
    expect(safeHref("//example.com")).toBe("/notificacoes");
  });
});

describe("kindOf", () => {
  it("falls back to a notice from the team for a kind it does not know", () => {
    expect(kindOf("vote")).toBe("vote");
    expect(kindOf("something")).toBe("team");
  });
});
