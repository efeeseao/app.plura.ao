"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { type z } from "zod";

import { authErrorMessage, UNKNOWN_ERROR } from "@/features/auth/errors";
import { limitReached } from "@/features/auth/limiter";
import {
  providerSchema,
  requestResetSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/features/auth/schemas";
import { maySignUp } from "@/features/launch/settings";
import { auth, enabledProviders } from "@/lib/auth";
import { hasRecentSession, requireOnboardedUser } from "@/lib/session";

/** Where someone lands after signing in. */
const AFTER_SIGN_IN = "/conta";

export interface FormState {
  /** A problem with the form as a whole, shown above the button. */
  error?: string;
  /** The first problem of each field, shown under it. */
  fieldErrors?: Record<string, string>;
  /** Set when the action worked and the form should give way to a confirmation. */
  done?: boolean;
}

/**
 * The forms validate in the browser with the same schemas, so this only
 * fails for a request that did not come from them. It is still checked:
 * the browser is never trusted.
 */
function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Turns a failed Better Auth call into a message. Anything unexpected is logged, not shown. */
const NOT_INVITED =
  "A Plura ainda não abriu. Até à abertura, só quem recebeu convite da equipa pode criar conta, com o email convidado.";

function failure(error: unknown): FormState {
  if (error instanceof APIError) {
    const code = typeof error.body?.code === "string" ? error.body.code : undefined;
    return { error: authErrorMessage(code) };
  }
  console.error("Authentication action failed", error);
  return { error: UNKNOWN_ERROR };
}

export async function signUp(input: unknown): Promise<FormState> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const limited = await limitReached("sign-up", parsed.data.email);
  if (limited) {
    return { error: limited };
  }
  if (!(await maySignUp(parsed.data.email))) {
    return { error: NOT_INVITED };
  }

  try {
    await auth().api.signUpEmail({
      body: { ...parsed.data, callbackURL: AFTER_SIGN_IN },
      headers: await headers(),
    });
  } catch (error) {
    return failure(error);
  }
  // The same answer whether or not the email already had an account.
  return { done: true };
}

export async function signIn(input: unknown): Promise<FormState> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const limited = await limitReached("sign-in", parsed.data.email);
  if (limited) {
    return { error: limited };
  }

  let secondFactor = false;
  try {
    const result = await auth().api.signInEmail({
      body: { ...parsed.data, callbackURL: AFTER_SIGN_IN },
      headers: await headers(),
    });
    secondFactor = "twoFactorRedirect" in result && result.twoFactorRedirect === true;
  } catch (error) {
    return failure(error);
  }
  redirect(secondFactor ? "/entrar/confirmar" : AFTER_SIGN_IN);
}

export async function requestPasswordReset(input: unknown): Promise<FormState> {
  const parsed = requestResetSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const limited = await limitReached("request-reset", parsed.data.email);
  if (limited) {
    return { error: limited };
  }

  try {
    await auth().api.requestPasswordReset({
      body: { email: parsed.data.email, redirectTo: "/repor-palavra-passe" },
      headers: await headers(),
    });
  } catch (error) {
    return failure(error);
  }
  // The same answer whether or not the email has an account.
  return { done: true };
}

export async function resetPassword(input: unknown): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf(parsed.error);
    return fieldErrors.token ? { error: authErrorMessage("INVALID_TOKEN") } : { fieldErrors };
  }
  const limited = await limitReached("reset-password");
  if (limited) {
    return { error: limited };
  }

  try {
    await auth().api.resetPassword({
      body: { token: parsed.data.token, newPassword: parsed.data.password },
      headers: await headers(),
    });
  } catch (error) {
    return failure(error);
  }
  return { done: true };
}

/** Starts the sign-in with Google or GitHub: sends the browser to the provider. */
export async function signInWithProvider(form: FormData): Promise<void> {
  const provider = providerSchema.safeParse(form.get("provider"));
  if (!provider.success) {
    redirect("/entrar?error=PROVIDER_NOT_FOUND");
  }

  if (await limitReached("provider")) {
    redirect("/entrar?error=TOO_MANY_ATTEMPTS");
  }
  if (!enabledProviders()[provider.data]) {
    redirect("/entrar?error=PROVIDER_NOT_CONFIGURED");
  }

  let url: string | undefined;
  try {
    const result = await auth().api.signInSocial({
      body: { provider: provider.data, callbackURL: AFTER_SIGN_IN, errorCallbackURL: "/entrar" },
      headers: await headers(),
    });
    url = result.url;
  } catch (error) {
    console.error("Could not start the provider sign-in", error);
  }
  redirect(url ?? "/entrar?error=PROVIDER_NOT_FOUND");
}

export async function linkSignInProvider(form: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const settings = "/definicoes/seguranca";
  const provider = providerSchema.safeParse(form.get("provider"));
  if (!provider.success || !enabledProviders()[provider.data]) {
    redirect(`${settings}?error=provider`);
  }
  if (!(await hasRecentSession())) {
    redirect(`${settings}?error=session`);
  }
  if (await limitReached("provider-link", user.email)) {
    redirect(`${settings}?error=rate`);
  }

  let url: string | undefined;
  try {
    const result = await auth().api.linkSocialAccount({
      body: {
        provider: provider.data,
        callbackURL: `${settings}?linked=1`,
        errorCallbackURL: `${settings}?linkError=1`,
      },
      headers: await headers(),
    });
    url = result.url;
  } catch {
    redirect(`${settings}?linkError=1`);
  }
  redirect(url || `${settings}?linkError=1`);
}

export async function signOut(): Promise<void> {
  await auth().api.signOut({ headers: await headers() });
  redirect("/entrar");
}
