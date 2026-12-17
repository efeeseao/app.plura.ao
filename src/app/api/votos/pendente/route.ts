import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { limitReached } from "@/features/auth/limiter";
import { parsePendingFavorite, PENDING_FAVORITE_COOKIE } from "@/features/favorites/rules";
import { applyFavorite } from "@/features/favorites/store";
import { parsePending, PENDING_VOTE_COOKIE } from "@/features/votes/rules";
import { applyVote } from "@/features/votes/store";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/**
 * Where someone lands after signing in when they had clicked a vote without a
 * session: the vote they asked for is recorded and they go back to the
 * project. The same goes for a project they had asked to save. Each cookie
 * is set by Plura's own action and read once.
 */
export async function GET(request: Request) {
  const store = await cookies();
  const pending = parsePending(store.get(PENDING_VOTE_COOKIE)?.value);
  store.delete(PENDING_VOTE_COOKIE);

  const favorite = parsePendingFavorite(store.get(PENDING_FAVORITE_COOKIE)?.value);
  store.delete(PENDING_FAVORITE_COOKIE);

  const user = await getCurrentUser();
  const home = new URL("/conta", request.url);
  const projectId = pending?.projectId ?? favorite;
  if (!projectId || !user?.onboarded) {
    return NextResponse.redirect(home);
  }
  const project = await db().project.findFirst({
    where: { id: projectId, status: "published" },
    select: { slug: true },
  });
  if (!project?.slug) {
    return NextResponse.redirect(home);
  }
  if (favorite && !(await limitReached("favorite-set", user.email))) {
    try {
      await applyFavorite(user.id, favorite, true);
    } catch (error) {
      console.error("Could not save the pending favourite", error);
    }
  }
  if (pending && !(await limitReached("project-vote", user.email))) {
    try {
      // Refused votes (the person's own project) simply leave things as they were.
      await applyVote(user.id, pending.projectId, pending.value);
    } catch (error) {
      console.error("Could not record the pending vote", error);
    }
  }
  return NextResponse.redirect(new URL(`/projectos/${project.slug}`, request.url));
}
