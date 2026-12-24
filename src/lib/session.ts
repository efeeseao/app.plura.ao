import "server-only";

import { io } from "next/cache";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";

/** The user as the rest of the app sees it: nothing from the session row leaves here. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  /** False until the person finishes onboarding. Always true for the team. */
  onboarded: boolean;
  /** The id of the session making this request. Not its token. */
  sessionId: string;
  role: Role;
}

export type Role = "user" | "moderator" | "admin";

const roleOf = (value: unknown): Role =>
  value === "admin" || value === "moderator" ? value : "user";

/**
 * What the session cookie says, before any rule is applied: who it belongs
 * to, and whether that account was banned.
 */
const readSession = cache(async () => {
  // Building the auth and database clients on first use draws random values.
  // `io()` tells Next.js that this happens per request, never in the static shell.
  await io();
  return auth().api.getSession({ headers: await headers() });
});

export async function hasRecentSession(): Promise<boolean> {
  const session = await readSession();
  if (!session || session.user.bannedAt) {
    return false;
  }
  const elapsed = Date.now() - new Date(session.session.createdAt).getTime();
  return elapsed >= 0 && elapsed < 15 * 60_000;
}

/** Whether the request comes from an account the team banned. It is treated as signed out everywhere. */
export async function isBanned(): Promise<boolean> {
  const session = await readSession();
  return Boolean(session?.user.bannedAt);
}

/**
 * The signed-in user, or null. Reads the session cookie, so it must be called
 * behind a `<Suspense>` boundary. Read once per request however often it is called.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  // A banned account keeps no access, even with a session that is still valid.
  if (!session || session.user.bannedAt) {
    return null;
  }
  const { id, name, email, image, onboardedAt, role } = session.user;
  return {
    id,
    name,
    email,
    image: image ?? null,
    // The team's accounts are made to work, not to join: they skip the welcome steps.
    onboarded: Boolean(onboardedAt) || roleOf(role) !== "user",
    sessionId: session.session.id,
    role: roleOf(role),
  };
});

/** The signed-in user. Sends anyone else to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/entrar");
  }
  return user;
}

/** The signed-in user, once onboarded. Anyone who has not finished is sent to do it. */
export async function requireOnboardedUser(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.onboarded) {
    redirect("/boas-vindas");
  }
  return user;
}

/**
 * The signed-in member of the team. Anyone else gets "not found": the
 * administration area does not say it exists to people who cannot use it.
 */
export async function requireStaff(
  minimum: "moderator" | "admin" = "moderator",
): Promise<CurrentUser> {
  const user = await getCurrentUser();
  const allowed = user?.role === "admin" || (minimum === "moderator" && user?.role === "moderator");
  // A moderator already knows the administration exists, so is told plainly
  // that this page is not theirs. Anyone else finds nothing here.
  if (user?.role === "moderator" && !allowed) {
    redirect("/admin/sem-permissao");
  }
  if (!user || !allowed) {
    notFound();
  }
  return user;
}
