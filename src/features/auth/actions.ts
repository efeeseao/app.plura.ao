"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { type z } from "zod";

import { authErrorMessage, UNKNOWN_ERROR } from "@/features/auth/errors";
import {
  providerSchema,
  requestResetSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/features/auth/schemas";
import { auth } from "@/lib/auth";

/** Where someone lands after signing in. */
const AFTER_SIGN_IN = "/conta";

export interface FormState {
  /** A problem with the form as a whole, shown above the button. */
  error?: string;
  /** The first problem of each field, shown under it. */
  fieldErrors?: Record<string, string>;
  /** What the person typed, so a failed submit does not empty the form. Never a password. */
  values?: Record<string, string>;
  /** Set when the action worked and the form should give way to a confirmation. */
  done?: boolean;
}

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

/** Turns a failed Better Auth call into a message. Anything unexpected is logged, not shown. */
function failure(error: unknown, values?: Record<string, string>): FormState {
  if (error instanceof APIError) {
    const code = typeof error.body?.code === "string" ? error.body.code : undefined;
    return { error: authErrorMessage(code), values };
  }
  console.error("Authentication action failed", error);
  return { error: UNKNOWN_ERROR, values };
}

export async function signUp(_previous: FormState, form: FormData): Promise<FormState> {
  const values = { name: text(form, "name"), email: text(form, "email") };
  const parsed = signUpSchema.safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  try {
    await auth().api.signUpEmail({
      body: { ...parsed.data, callbackURL: AFTER_SIGN_IN },
      headers: await headers(),
    });
  } catch (error) {
    return failure(error, values);
  }
  // The same answer whether or not the email already had an account.
  return { done: true, values: { email: parsed.data.email } };
}

export async function signIn(_previous: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = signInSchema.safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  try {
    await auth().api.signInEmail({
      body: { ...parsed.data, callbackURL: AFTER_SIGN_IN },
      headers: await headers(),
    });
  } catch (error) {
    return failure(error, values);
  }
  redirect(AFTER_SIGN_IN);
}

export async function requestPasswordReset(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = requestResetSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error), values };
  }

  try {
    await auth().api.requestPasswordReset({
      body: { email: parsed.data.email, redirectTo: "/repor-palavra-passe" },
      headers: await headers(),
    });
  } catch (error) {
    return failure(error, values);
  }
  // The same answer whether or not the email has an account.
  return { done: true, values: { email: parsed.data.email } };
}

export async function resetPassword(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: text(form, "token"),
    password: text(form, "password"),
  });
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf(parsed.error);
    return fieldErrors.token ? { error: authErrorMessage("INVALID_TOKEN") } : { fieldErrors };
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

export async function signOut(): Promise<void> {
  await auth().api.signOut({ headers: await headers() });
  redirect("/entrar");
}
