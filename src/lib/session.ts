import "server-only";

import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";

/** The user as the rest of the app sees it: nothing from the session row leaves here. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  /** False until the person finishes onboarding. */
  onboarded: boolean;
  /** The id of the session making this request. Not its token. */
  sessionId: string;
}

/**
 * The signed-in user, or null. Reads the session cookie, so it must be called
 * behind a `<Suspense>` boundary. Read once per request however often it is called.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Building the auth and database clients on first use draws random values.
  // `io()` tells Next.js that this happens per request, never in the static shell.
  await io();
  const requestHeaders = await headers();
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) {
    return null;
  }
  const { id, name, email, image, onboardedAt } = session.user;
  return {
    id,
    name,
    email,
    image: image ?? null,
    onboarded: Boolean(onboardedAt),
    sessionId: session.session.id,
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
