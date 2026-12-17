"use server";

import { cookies } from "next/headers";

import { limitReached } from "@/features/auth/limiter";
import {
  favoriteSchema,
  PENDING_FAVORITE_COOKIE,
  PENDING_FAVORITE_SECONDS,
} from "@/features/favorites/rules";
import { applyFavorite } from "@/features/favorites/store";
import { getCurrentUser } from "@/lib/session";

export type SetFavoriteResult =
  | { ok: true; saved: boolean }
  | { ok: false; error: string }
  /** The person has to sign in, or finish signing up, before the project is saved. */
  | { ok: false; goTo: string };

const FAILED = "Não foi possível guardar. Tente outra vez.";

/** Saves a project to the person's own list, or takes it off. */
export async function setFavorite(input: unknown): Promise<SetFavoriteResult> {
  const parsed = favoriteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: FAILED };
  }
  const { projectId, saved } = parsed.data;

  const user = await getCurrentUser();
  if (!user?.onboarded) {
    // Keep the click: once the person is in, the project is saved for them.
    if (saved) {
      (await cookies()).set(PENDING_FAVORITE_COOKIE, projectId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: PENDING_FAVORITE_SECONDS,
        path: "/",
      });
    }
    return { ok: false, goTo: user ? "/boas-vindas" : "/entrar" };
  }
  const limited = await limitReached("favorite-set", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  try {
    return await applyFavorite(user.id, projectId, saved);
  } catch (error) {
    console.error("Could not save the favourite", error);
    return { ok: false, error: FAILED };
  }
}
