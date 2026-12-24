import "server-only";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { type CurrentUser, hasRecentSession } from "@/lib/session";

const PROOF_MS = 15 * 60_000;

export async function confirmStaffSession(user: CurrentUser): Promise<string | undefined> {
  if (!(await hasRecentSession())) {
    return "Volte a entrar na sua conta para confirmar esta acção.";
  }
  if (env().STAFF_MFA_REQUIRED !== "on") {
    return;
  }
  const confirmed = await db().session.findFirst({
    where: {
      id: user.sessionId,
      userId: user.id,
      user: { twoFactorEnabled: true },
      staffVerifiedAt: { gte: new Date(Date.now() - PROOF_MS) },
    },
    select: { id: true },
  });
  return confirmed
    ? undefined
    : "Confirme o segundo factor em Definições → Segurança para continuar.";
}

export async function recordStaffVerification(token: string) {
  await db().session.updateMany({
    where: {
      token,
      user: { role: { in: ["admin", "moderator"] }, bannedAt: null, twoFactorEnabled: true },
    },
    data: { staffVerifiedAt: new Date() },
  });
}
