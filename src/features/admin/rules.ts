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
  "vote.invalidated": "Invalidou o voto",
  "vote.restored": "Repôs o voto",
  "user.hidden": "Ocultou a conta",
  "user.unhidden": "Repôs a conta",
  "user.banned": "Baniu a conta",
  "user.trusted": "Marcou como criador de confiança",
  "user.untrusted": "Retirou a marca de criador de confiança",
  "role.changed": "Mudou o papel",
  "setting.changed": "Mudou uma definição",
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

const DAY = 86_400_000;

/** "menos de 1 dia", "12 dias": how old the account was when it voted. A young account is a signal, not proof. */
export function accountAgeAt(createdAt: Date, votedAt: Date) {
  const days = Math.floor((votedAt.getTime() - createdAt.getTime()) / DAY);
  return {
    label: days < 1 ? "menos de 1 dia" : days === 1 ? "1 dia" : `${days} dias`,
    young: days < 1,
  };
}
