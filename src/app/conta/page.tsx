import { type Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { parsePendingFavorite, PENDING_FAVORITE_COOKIE } from "@/features/favorites/rules";
import { ensureProfile } from "@/features/profile/queries";
import { parsePending, PENDING_VOTE_COOKIE } from "@/features/votes/rules";
import { getCurrentUser, isBanned } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Where signing in and verifying an email land. It shows nothing: it sends
 * each person to the page that fits the state of their account.
 */
async function Destination({ searchParams }: PageProps<"/conta">): Promise<never> {
  const { error } = await searchParams;
  if (await isBanned()) {
    redirect("/entrar?error=ACCOUNT_BANNED");
  }
  const user = await getCurrentUser();
  if (!user) {
    // A failed verification link lands here with `?error=`: carry it to the sign-in page.
    redirect(typeof error === "string" ? `/entrar?error=${encodeURIComponent(error)}` : "/entrar");
  }
  if (!user.onboarded) {
    redirect("/boas-vindas");
  }
  // Someone who voted or saved before signing in goes back to that project, with it recorded.
  const store = await cookies();
  if (
    parsePending(store.get(PENDING_VOTE_COOKIE)?.value) ||
    parsePendingFavorite(store.get(PENDING_FAVORITE_COOKIE)?.value)
  ) {
    redirect("/api/votos/pendente");
  }
  // The team lands where its work is.
  if (user.role !== "user") {
    redirect("/admin");
  }
  const profile = await ensureProfile(user);
  redirect(`/@${profile.username}`);
}

export default function Page(props: PageProps<"/conta">) {
  return (
    <Suspense fallback={null}>
      <Destination {...props} />
    </Suspense>
  );
}
