"use server";

import { APIError } from "better-auth/api";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { type z } from "zod";

import { type FormState } from "@/features/auth/actions";
import { passwordChangedEmail } from "@/features/auth/emails";
import { authErrorMessage, UNKNOWN_ERROR } from "@/features/auth/errors";
import { limitReached } from "@/features/auth/limiter";
import { clearCommentTrace, commentTraceOf } from "@/features/comments/store";
import { preferencesSchema } from "@/features/onboarding/schema";
import { deleteAvatarFile } from "@/features/profile/avatar-storage";
import { ensureProfile, hasPassword } from "@/features/profile/queries";
import {
  changePasswordSchema,
  deleteAccountSchema,
  profileSchema,
} from "@/features/profile/schema";
import { usernameLockedUntil } from "@/features/profile/username";
import { deleteFiles } from "@/features/projects/storage";
import { recount } from "@/features/votes/store";
import { auth } from "@/lib/auth";
import { isBadgeChoice, NO_BADGE } from "@/lib/badges";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { requireOnboardedUser } from "@/lib/session";

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

function failure(error: unknown): FormState {
  if (error instanceof APIError) {
    const code = typeof error.body?.code === "string" ? error.body.code : undefined;
    return { error: authErrorMessage(code) };
  }
  console.error("Profile action failed", error);
  return { error: UNKNOWN_ERROR };
}

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

const dateFormat = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long" });

/** Saves the name, the username and what the public profile says. */
export async function updateProfile(input: unknown): Promise<FormState> {
  const user = await requireOnboardedUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { name, username, ...rest } = parsed.data;
  const current = await ensureProfile(user);

  const changesUsername = username !== current.username;
  if (changesUsername) {
    const lockedUntil = usernameLockedUntil(current.usernameChangedAt, new Date());
    if (lockedUntil) {
      return {
        fieldErrors: {
          username: `Mudou o nome de utilizador há pouco. Pode voltar a mudar a ${dateFormat.format(lockedUntil)}.`,
        },
      };
    }
  }

  try {
    await db().$transaction([
      db().profile.update({
        where: { userId: user.id },
        data: {
          ...rest,
          username,
          ...(changesUsername && { usernameChangedAt: new Date() }),
        },
      }),
      db().user.update({ where: { id: user.id }, data: { name } }),
    ]);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { fieldErrors: { username: "Este nome de utilizador já está a ser usado." } };
    }
    console.error("Could not save the profile", error);
    return { error: UNKNOWN_ERROR };
  }
  refresh();
  return { done: true };
}

/** Saves the onboarding answers that stay editable: who the person is, what they want, where they live. */
export async function updatePreferences(input: unknown): Promise<FormState> {
  const user = await requireOnboardedUser();
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { profiles, objectives, residence, province, country, originProvince } = parsed.data;

  try {
    await db().onboarding.update({
      where: { userId: user.id },
      data: {
        profiles,
        objectives,
        residence,
        province: province ?? null,
        country: country ?? null,
        originProvince: originProvince ?? null,
      },
    });
  } catch (error) {
    console.error("Could not save the preferences", error);
    return { error: UNKNOWN_ERROR };
  }
  return { done: true };
}

/** Changes the password and signs out every other device. */
export async function changePassword(input: unknown): Promise<FormState> {
  const user = await requireOnboardedUser();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const limited = await limitReached("change-password", user.email);
  if (limited) {
    return { error: limited };
  }

  try {
    await auth().api.changePassword({
      body: { ...parsed.data, revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError && error.body?.code === "INVALID_PASSWORD") {
      return { fieldErrors: { currentPassword: "A palavra-passe actual não está certa." } };
    }
    return failure(error);
  }

  // Tell the owner, in case it was someone else. A failed email must not undo the change.
  try {
    await sendEmail(passwordChangedEmail(user, `${env().BETTER_AUTH_URL}/recuperar-palavra-passe`));
  } catch (error) {
    console.error("Could not send the password-changed email", error);
  }
  return { done: true };
}

/** Removes the profile photo, back to the initial of the name. */
export async function removeAvatar(): Promise<void> {
  const user = await requireOnboardedUser();
  const profile = await ensureProfile(user);
  await db().$transaction([
    db().user.update({ where: { id: user.id }, data: { image: null } }),
    db().profile.update({ where: { userId: user.id }, data: { avatarKey: null } }),
  ]);
  if (profile.avatarKey) {
    await deleteAvatarFile(profile.avatarKey);
  }
  refresh();
}

/**
 * Ends one session, on another device. The form carries the session's id,
 * never its token, and the query only reaches sessions of the person asking.
 */
export async function revokeSession(form: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = form.get("sessionId");
  if (typeof id === "string" && id !== user.sessionId) {
    await db().session.deleteMany({ where: { id, userId: user.id } });
  }
  // Show the list as it is now.
  refresh();
}

/** Ends every session except the one asking. */
export async function revokeOtherSessions(): Promise<void> {
  const user = await requireOnboardedUser();
  await db().session.deleteMany({ where: { userId: user.id, id: { not: user.sessionId } } });
  // Show the list as it is now.
  refresh();
}

/**
 * Deletes the account and everything tied to it. The person types their
 * username; accounts with a password must give it, the others must have
 * signed in within the last day.
 */
export async function deleteAccount(input: unknown): Promise<FormState> {
  const user = await requireOnboardedUser();
  const parsed = deleteAccountSchema.safeParse(input);
  const profile = await ensureProfile(user);
  if (!parsed.success || parsed.data.confirmation !== profile.username) {
    return {
      fieldErrors: { confirmation: "Escreva o seu nome de utilizador tal como aparece acima." },
    };
  }
  if ((await hasPassword(user.id)) && !parsed.data.password) {
    return { fieldErrors: { password: "Escreva a sua palavra-passe." } };
  }
  const limited = await limitReached("delete-account", user.email);
  if (limited) {
    return { error: limited };
  }

  // The person's projects go with the account. Note their images now: once
  // the rows are gone, nothing says which files were theirs.
  const trace = await commentTraceOf(user.id);
  const voted = await db().projectVote.findMany({
    where: { userId: user.id, project: { ownerId: { not: user.id } } },
    select: { projectId: true },
  });
  const [logos, images] = await Promise.all([
    db().project.findMany({ where: { ownerId: user.id }, select: { logoKey: true } }),
    db().projectImage.findMany({
      where: { project: { ownerId: user.id } },
      select: { key: true },
    }),
  ]);

  try {
    await auth().api.deleteUser({
      body: parsed.data.password ? { password: parsed.data.password } : {},
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      const code = error.body?.code;
      if (code === "INVALID_PASSWORD") {
        return { fieldErrors: { password: "A palavra-passe não está certa." } };
      }
      if (code === "SESSION_EXPIRED" || code === "CREDENTIAL_ACCOUNT_NOT_FOUND") {
        return {
          error: "Por segurança, saia, volte a entrar e apague a conta logo a seguir.",
        };
      }
    }
    return failure(error);
  }

  // The person's votes went with the account: the projects they voted on are recounted.
  for (const { projectId } of voted) {
    await recount(db(), projectId).catch((error: unknown) => {
      console.error("Could not recount the votes of a project", error);
    });
  }

  // Their comments go too; one with replies leaves a note in its place.
  await clearCommentTrace(trace).catch((error: unknown) => {
    console.error("Could not clear the comments of a deleted account", error);
  });

  // The rows are gone with the user. The files are in storage: remove them too.
  await deleteFiles([
    profile.avatarKey,
    ...logos.map((project) => project.logoKey),
    ...images.map((image) => image.key),
  ]);
  redirect("/conta-apagada");
}

/** Saves which badge goes beside the person's name: one they hold, or none. */
export async function chooseBadge(choice: unknown): Promise<FormState> {
  const user = await requireOnboardedUser();
  if (!isBadgeChoice(choice)) {
    return { error: UNKNOWN_ERROR };
  }
  try {
    if (choice !== NO_BADGE) {
      const held = await db().userBadge.findUnique({
        where: { userId_badgeKey: { userId: user.id, badgeKey: choice } },
        select: { id: true },
      });
      if (!held) {
        return { error: "Esse distintivo não é seu." };
      }
    }
    await ensureProfile(user);
    await db().profile.update({ where: { userId: user.id }, data: { shownBadge: choice } });
  } catch (error) {
    console.error("Could not save the badge choice", error);
    return { error: UNKNOWN_ERROR };
  }
  refresh();
  return { done: true };
}
