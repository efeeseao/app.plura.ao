import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { ensureProfile } from "@/features/profile/queries";
import { getCurrentUser } from "@/lib/session";

async function Account() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Button asChild variant="outline">
        <Link href="/entrar">Entrar</Link>
      </Button>
    );
  }
  if (!user.onboarded) {
    return (
      <Button asChild variant="outline">
        <Link href="/boas-vindas">Concluir o registo</Link>
      </Button>
    );
  }
  const profile = await ensureProfile(user);
  return (
    <div className="flex items-center gap-3">
      <Button asChild>
        <Link href="/projectos/meus">Publicar</Link>
      </Button>
      <UserMenu name={user.name} image={user.image} username={profile.username} />
    </div>
  );
}

/** The bar at the top of every product page: the way home, and the account. */
export function SiteHeader() {
  return (
    <header className="border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo interactive className="text-2xl" />
        </Link>
        <Suspense
          fallback={
            <div aria-hidden="true" className="size-10 animate-pulse rounded-full bg-muted" />
          }
        >
          <Account />
        </Suspense>
      </div>
    </header>
  );
}
