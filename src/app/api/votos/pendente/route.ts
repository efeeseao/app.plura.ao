import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { limitReached } from "@/features/auth/limiter";
import { parsePending, PENDING_VOTE_COOKIE } from "@/features/votes/rules";
import { applyVote } from "@/features/votes/store";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/**
 * Where someone lands after signing in when they had clicked a vote without a
 * session: the vote they asked for is recorded and they go back to the
 * project. The cookie is set by Plura's own vote action and read once.
 */
export async function GET(request: Request) {
  const store = await cookies();
  const pending = parsePending(store.get(PENDING_VOTE_COOKIE)?.value);
  store.delete(PENDING_VOTE_COOKIE);

  const user = await getCurrentUser();
  const home = new URL("/conta", request.url);
  if (!pending || !user?.onboarded) {
    return NextResponse.redirect(home);
  }
  const project = await db().project.findFirst({
    where: { id: pending.projectId, status: "published" },
    select: { slug: true },
  });
  if (!project?.slug) {
    return NextResponse.redirect(home);
  }
  if (!(await limitReached("project-vote", user.email))) {
    try {
      // Refused votes (the person's own project) simply leave things as they were.
      await applyVote(user.id, pending.projectId, pending.value);
    } catch (error) {
      console.error("Could not record the pending vote", error);
    }
  }
  return NextResponse.redirect(new URL(`/projectos/${project.slug}`, request.url));
}
