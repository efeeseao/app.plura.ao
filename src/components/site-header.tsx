import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { HeaderSearch } from "@/components/header-search";
import { Link } from "@/components/link";
import { SiteNav, SiteNavMenu } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { LanguageSwitch } from "@/features/i18n/language-switch";
import { getTranslations } from "@/features/i18n/server";
import { SiteVisitBeacon } from "@/features/metrics/beacon";
import { Bell } from "@/features/notifications/bell";
import { bellFor } from "@/features/notifications/queries";
import { ensureProfile, publicVerificationOf } from "@/features/profile/queries";
import { Celebrations } from "@/features/project-badges/celebrations";
import { pendingCelebrations } from "@/features/project-badges/queries";
import { BannerSlot } from "@/features/promotions/display";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { getCurrentUser } from "@/lib/session";

async function Account() {
  const t = await getTranslations();

  const user = await getCurrentUser();
  if (!user) {
    return (
      <Button asChild variant="outline">
        <Link href="/entrar">{t("Entrar")}</Link>
      </Button>
    );
  }
  if (!user.onboarded) {
    return (
      <Button asChild variant="outline">
        <Link href="/boas-vindas">
          {t("Concluir")}
          <span className="hidden sm:inline">{t(" o registo")}</span>
        </Link>
      </Button>
    );
  }
  const [profile, bell, celebrations, verified] = await Promise.all([
    ensureProfile(user),
    bellFor(user.id),
    pendingCelebrations(user.id),
    publicVerificationOf(user.id),
  ]);
  const staff = user.role !== "user";
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {/* The team is here to look after the projects of others, not to publish. On a phone the
          same link is in the account menu, and the room goes to the bell and the avatar. */}
      <Button asChild className="hidden sm:inline-flex">
        {staff ? (
          <Link href="/admin">{t("Administração")}</Link>
        ) : (
          <Link href="/projectos/meus">{t("Publicar")}</Link>
        )}
      </Button>
      <Bell unread={bell.unread} latest={bell.latest} />
      {/* Over the whole site, on the first visit after a project of theirs earns a badge. */}
      <Celebrations items={celebrations} />
      <UserMenu
        name={user.name}
        image={user.image}
        username={profile.username}
        staff={staff}
        verified={verified}
      />
    </div>
  );
}

/** The bar at the top of every product page: the way home, and the account. */
export function SiteHeader() {
  return (
    <>
      <SiteVisitBeacon />
      <Suspense fallback={null}>
        <BannerSlot />
      </Suspense>
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6">
          <div className="flex items-center gap-5 sm:gap-7">
            <Link
              href="/"
              className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Logo interactive className="text-2xl" />
            </Link>
            <SiteNav />
          </div>
          <HeaderSearch className="hidden max-w-xs flex-1 md:block" />
          <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
            <Suspense fallback={null}>
              <LanguageSwitch />
            </Suspense>
            <ThemeToggle />
            <Suspense
              fallback={
                <div aria-hidden="true" className="size-10 animate-pulse rounded-full bg-muted" />
              }
            >
              <Account />
            </Suspense>
            <SiteNavMenu />
          </div>
        </div>
      </header>
    </>
  );
}
