"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { limitReached } from "@/features/auth/limiter";
import { recordStaffVerification } from "@/features/auth/staff-mfa";
import { auth } from "@/lib/auth";
import { getCurrentUser, hasRecentSession } from "@/lib/session";

export interface MfaState {
  error?: string;
  secret?: string;
  backupCodes?: string[];
  done?: boolean;
}

const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/);
const recoverySchema = z.string().trim().min(8).max(32);

export async function startStaffMfa(_: MfaState, form: FormData): Promise<MfaState> {
  const user = await getCurrentUser();
  if (!user || user.role === "user" || !(await hasRecentSession())) {
    return { error: "Volte a entrar na sua conta para configurar a autenticação." };
  }
  const password = z
    .string()
    .max(1024)
    .safeParse(form.get("password") ?? "");
  if (!password.success) {
    return { error: "Verifique a palavra-passe." };
  }
  const limited = await limitReached("staff-mfa", user.email);
  if (limited) {
    return { error: limited };
  }
  try {
    const result = await auth().api.enableTwoFactor({
      body: { method: "totp", password: password.data || undefined },
      headers: await headers(),
    });
    if (result.method === "totp" && result.totpURI) {
      const secret = new URL(result.totpURI).searchParams.get("secret");
      if (secret) {
        return { secret, backupCodes: result.backupCodes };
      }
    }
  } catch {
    return { error: "Não foi possível configurar a autenticação. Verifique a palavra-passe." };
  }
  return { error: "Não foi possível configurar a autenticação." };
}

export async function verifyStaffMfa(_: MfaState, form: FormData): Promise<MfaState> {
  const user = await getCurrentUser();
  if (!user || user.role === "user" || !(await hasRecentSession())) {
    return { error: "Volte a entrar na sua conta antes de confirmar o código." };
  }
  const code = codeSchema.safeParse(form.get("code"));
  if (!code.success) {
    return { error: "Introduza o código de seis dígitos." };
  }
  const limited = await limitReached("staff-mfa", user.email);
  if (limited) {
    return { error: limited };
  }
  try {
    const result = await auth().api.verifyTOTP({
      body: { code: code.data },
      headers: await headers(),
    });
    await recordStaffVerification(result.token);
    return { done: true };
  } catch {
    return { error: "Não foi possível confirmar o código. Tente com um código actual." };
  }
}

export async function completeMfaSignIn(_: MfaState, form: FormData): Promise<MfaState> {
  if (await getCurrentUser()) {
    redirect("/conta");
  }
  const recovery = form.get("method") === "recovery";
  const code = (recovery ? recoverySchema : codeSchema).safeParse(form.get("code"));
  if (!code.success) {
    return { error: "Introduza um código válido." };
  }
  const limited = await limitReached("staff-mfa");
  if (limited) {
    return { error: limited };
  }
  try {
    const head = await headers();
    const result = recovery
      ? await auth().api.verifyBackupCode({ body: { code: code.data }, headers: head })
      : await auth().api.verifyTOTP({ body: { code: code.data }, headers: head });
    if (result.token) {
      await recordStaffVerification(result.token);
    }
  } catch {
    return { error: "O código é inválido ou a sessão expirou. Tente entrar novamente." };
  }
  redirect("/conta");
}
