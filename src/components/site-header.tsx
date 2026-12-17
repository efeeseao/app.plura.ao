import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { HeaderSearch } from "@/components/header-search";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { Bell } from "@/features/notifications/bell";
import { bellFor } from "@/features/notifications/queries";
import { ensureProfile } from "@/features/profile/queries";
import { Celebrations } from "@/features/project-badges/celebrations";
import { pendingCelebrations } from "@/features/project-badges/queries";
import { BannerSlot } from "@/features/promotions/display";
import { ThemeToggle } from "@/features/theme/theme-toggle";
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
  const [profile, bell, celebrations] = await Promise.all([
    ensureProfile(user),
    bellFor(user.id),
    pendingCelebrations(user.id),
  ]);
  const staff = user.role !== "user";
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {/* The team is here to look after the projects of others, not to publish. */}
      <Button asChild>
        {staff ? (
          <Link href="/admin">Administração</Link>
        ) : (
          <Link href="/projectos/meus">Publicar</Link>
        )}
      </Button>
      <Bell unread={bell.unread} latest={bell.latest} />
      {/* Over the whole site, on the first visit after a project of theirs earns a badge. */}
      <Celebrations items={celebrations} />
      <UserMenu name={user.name} image={user.image} username={profile.username} staff={staff} />
    </div>
  );
}

/** The bar at the top of every product page: the way home, and the account. */
export function SiteHeader() {
  return (
    <>
      <Suspense fallback={null}>
        <BannerSlot />
      </Suspense>
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-5 sm:gap-7">
            <Link
              href="/"
              className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Logo interactive className="text-2xl" />
            </Link>
            <nav aria-label="Principal">
              <ul className="flex gap-4 text-sm font-medium sm:gap-5">
                <li>
                  <Link
                    href="/projectos"
                    className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    Explorar
                  </Link>
                </li>
                <li>
                  <Link
                    href="/ranking"
                    className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    Ranking
                  </Link>
                </li>
                <li>
                  <Link
                    href="/anuncios"
                    className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    Anúncios
                  </Link>
                </li>
                <li className="hidden sm:block">
                  <Link
                    href="/projectos/categorias"
                    className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    Categorias
                  </Link>
                </li>
                <li>
                  <Link
                    href="/mapa"
                    className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    Mapa
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
          <HeaderSearch className="hidden max-w-xs flex-1 md:block" />
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Suspense
              fallback={
                <div aria-hidden="true" className="size-10 animate-pulse rounded-full bg-muted" />
              }
            >
              <Account />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}
