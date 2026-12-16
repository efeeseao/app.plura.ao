import "server-only";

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
}

/**
 * The signed-in user, or null. Reads the session cookie, so it must be called
 * behind a `<Suspense>` boundary. Read once per request however often it is called.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) {
    return null;
  }
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
});

/** The signed-in user. Sends anyone else to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/entrar");
  }
  return user;
}
