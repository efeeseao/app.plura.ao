import { z } from "zod";

import type { Role } from "@/lib/session";

export const roleOptions = [
  { value: "user", label: "Membro" },
  { value: "moderator", label: "Moderador" },
  { value: "admin", label: "Administrador" },
] as const satisfies readonly { value: Role; label: string }[];

export const roleSchema = z.enum(["user", "moderator", "admin"]);

export function roleLabel(role: string): string {
  return roleOptions.find((option) => option.value === role)?.label ?? "Membro";
}

/** Why the team did something. It is shown to the person it concerns, so it has to say something. */
export const reasonSchema = z
  .string()
  .trim()
  .min(10, "Escreva o motivo: a pessoa visada vai lê-lo.")
  .max(500, "Use no máximo 500 caracteres.");

interface Person {
  id: string;
  role: string;
  bannedAt: Date | null;
}

/**
 * Why an administrator may not sanction or change someone, or nothing when
 * they may. `admins` is how many administrators can still sign in.
 */
export function sanctionRefusal(
  actorId: string,
  target: Person | null,
  admins: number,
): string | undefined {
  if (!target) {
    return "Esta conta já não existe.";
  }
  if (target.id === actorId) {
    return "Não pode aplicar esta acção à sua própria conta.";
  }
  if (target.bannedAt) {
    return "Esta conta foi banida: já não há nada a mudar nela.";
  }
  if (target.role === "admin" && admins <= 1) {
    return "Esta é a única conta de administrador. Nomeie outra antes.";
  }
  return undefined;
}

/** What each recorded action reads as in the audit log. */
export const actionLabels: Record<string, string> = {
  "project.approved": "Aprovou o projecto",
  "project.changes-requested": "Pediu alterações ao projecto",
  "project.rejected": "Rejeitou o projecto",
  "project.hidden": "Ocultou o projecto",
  "project.restored": "Repôs o projecto",
  "comment.hidden": "Ocultou o comentário",
  "comment.shown": "Repôs o comentário",
  "comment.deleted": "Apagou o comentário",
  "reports.dismissed": "Arquivou as denúncias do comentário",
  "target-reports.dismissed": "Arquivou as denúncias de",
  "announcement.approved": "Aprovou o anúncio",
  "announcement.rejected": "Não aceitou o anúncio",
  "announcement.hidden": "Ocultou o anúncio",
  "announcement.restored": "Repôs o anúncio",
  "revision.approved": "Aprovou alterações ao projecto",
  "revision.rejected": "Recusou alterações ao projecto",
  "vote.invalidated": "Invalidou o voto",
  "vote.restored": "Repôs o voto",
  "user.hidden": "Ocultou a conta",
  "user.unhidden": "Repôs a conta",
  "user.banned": "Baniu a conta",
  "user.trusted": "Marcou como criador de confiança",
  "user.untrusted": "Retirou a marca de criador de confiança",
  "role.changed": "Mudou o papel",
  "setting.changed": "Mudou uma definição",
  "feature.approved": "Aprovou o destaque de",
  "feature.rejected": "Não aceitou o destaque de",
  "feature.created": "Pôs em destaque",
  "feature.ended": "Terminou o destaque de",
  "promotion.created": "Criou a publicidade",
  "promotion.updated": "Alterou a publicidade",
  "promotion.paused": "Pôs em pausa a publicidade",
  "promotion.resumed": "Retomou a publicidade",
  "promotion.deleted": "Apagou a publicidade",
  "sponsor.created": "Adicionou o patrocinador",
  "sponsor.updated": "Alterou o patrocinador",
  "sponsor.deleted": "Retirou o patrocinador",
  "ranking.closed": "Fechou o ranking da",
  "badge.granted": "Atribuiu um distintivo a",
  "badge.revoked": "Retirou um distintivo a",
};

export function actionLabel(action: string): string {
  return actionLabels[action] ?? action;
}

/** Whether a new project goes through the team first, given the switch and who sends it. */
export function needsReview(reviewOn: boolean, ownerTrusted: boolean): boolean {
  return reviewOn && !ownerTrusted;
}

const MINUTE = 60_000;
const DAY = 86_400_000;
/** An account that votes this soon after being created was probably made to vote. */
export const QUICK_VOTE_MINUTES = 10;

/**
 * "8 minutos", "menos de 1 dia", "12 dias": how old the account was when it
 * voted. A young account is a signal, not proof.
 */
export function accountAgeAt(createdAt: Date, votedAt: Date) {
  const elapsed = votedAt.getTime() - createdAt.getTime();
  const days = Math.floor(elapsed / DAY);
  const minutes = Math.max(0, Math.floor(elapsed / MINUTE));
  const quick = minutes < QUICK_VOTE_MINUTES;
  return {
    label: quick
      ? minutes === 1
        ? "1 minuto"
        : `${minutes} minutos`
      : days < 1
        ? "menos de 1 dia"
        : days === 1
          ? "1 dia"
          : `${days} dias`,
    young: days < 1,
    quick,
  };
}

/**
 * Which voters of one project came from the same place. Each voter brings the
 * origins of their sessions; two voters who share any of them, directly or
 * through a third, land in the same group. Groups are lettered by size, and a
 * voter alone has none. A shared origin is a signal, not proof: a family, a
 * school or an office shares one too.
 */
export function sharedOrigins(
  voters: { userId: string; origins: string[] }[],
): Map<string, { group: string; size: number }> {
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    const up = parent.get(id) ?? id;
    if (up === id) {
      return id;
    }
    const root = find(up);
    parent.set(id, root);
    return root;
  };
  const firstAt = new Map<string, string>();
  for (const voter of voters) {
    parent.set(voter.userId, find(voter.userId));
    for (const origin of new Set(voter.origins)) {
      const first = firstAt.get(origin);
      if (first === undefined) {
        firstAt.set(origin, voter.userId);
      } else {
        parent.set(find(voter.userId), find(first));
      }
    }
  }
  const members = new Map<string, string[]>();
  for (const voter of voters) {
    const root = find(voter.userId);
    members.set(root, [...(members.get(root) ?? []), voter.userId]);
  }
  const groups = [...members.values()]
    .filter((ids) => ids.length > 1)
    .sort((a, b) => b.length - a.length);
  const result = new Map<string, { group: string; size: number }>();
  groups.forEach((ids, index) => {
    const group = index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
    for (const id of ids) {
      result.set(id, { group, size: ids.length });
    }
  });
  return result;
}
