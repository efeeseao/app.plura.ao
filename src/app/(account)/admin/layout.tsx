import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Metadata } from "next";
import { type ComponentProps, Suspense } from "react";

import { Logo, LogoMark } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { SiteFooter } from "@/components/site-footer";
import { Loading, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/features/admin/admin-nav";
import { adminCounts } from "@/features/admin/queries";
import { roleLabel } from "@/features/admin/rules";
import { maintenanceIsOn } from "@/features/admin/settings";
import { Bell } from "@/features/notifications/bell";
import { bellFor } from "@/features/notifications/queries";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

function AdminBrand() {
  return (
    <Link
      href="/admin"
      aria-label="Plura, resumo da administração"
      className="flex items-center justify-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring admin-sidebar:justify-start"
    >
      <LogoMark className="size-6 admin-sidebar:hidden" />
      <Logo className="hidden text-2xl admin-sidebar:inline-flex" />
      <span className="hidden border-l pl-3 text-sm font-medium admin-sidebar:block">
        Administração
      </span>
    </Link>
  );
}

async function Workspace({ children }: Pick<LayoutProps<"/admin">, "children">) {
  const user = await requireStaff();
  const [counts, maintenance, bell] = await Promise.all([
    adminCounts(),
    maintenanceIsOn(),
    bellFor(user.id),
  ]);
  const groups: ComponentProps<typeof AdminNav>["groups"] = [
    {
      title: "Visão geral",
      items: [
        { href: "/admin", label: "Resumo" },
        { href: "/admin/numeros", label: "Números" },
      ],
    },
    {
      title: "Moderação",
      items: [
        { href: "/admin/revisao", label: "Fila de revisão", count: counts.queue },
        { href: "/admin/anuncios", label: "Anúncios", count: counts.announcements },
        { href: "/admin/denuncias", label: "Denúncias", count: counts.targetReports },
        { href: "/admin/comentarios", label: "Comentários", count: counts.reports },
        { href: "/admin/registo", label: "Registo de acções" },
      ],
    },
  ];

  if (user.role === "admin") {
    groups.push({
      title: "Gestão",
      items: [
        { href: "/admin/projectos", label: "Projectos e votos" },
        { href: "/admin/utilizadores", label: "Utilizadores" },
        { href: "/admin/destaques", label: "Destaques", count: counts.features },
        { href: "/admin/publicidade", label: "Publicidade" },
        { href: "/admin/convites", label: "Convites" },
        { href: "/admin/lista-de-espera", label: "Lista de espera" },
      ],
    });
  }
  const account = { name: user.name, image: user.image, role: roleLabel(user.role) };

  return (
    <div className="flex min-h-dvh flex-col pl-14 admin-rail-short:pl-20 admin-sidebar:pl-64">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-14 flex-col gap-2 border-r bg-sidebar px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] text-sidebar-foreground admin-rail-short:w-20 admin-sidebar:w-64 admin-sidebar:gap-4 admin-sidebar:px-4 admin-sidebar:pt-[max(1rem,env(safe-area-inset-top))] admin-sidebar:pb-[max(1rem,env(safe-area-inset-bottom))] [@media(max-height:21rem)]:overflow-y-auto">
        <div className="border-b pb-2 admin-sidebar:px-2 admin-sidebar:pb-4">
          <AdminBrand />
        </div>
        <AdminNav groups={groups} user={account} />
      </aside>
      <header className="border-b bg-card">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-end gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost">
              <Link href="/">
                Ver o site
                <HugeiconsIcon icon={ArrowUpRight01Icon} aria-hidden="true" />
              </Link>
            </Button>
            <Bell unread={bell.unread} latest={bell.latest} />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {maintenance && (
          <p
            data-maintenance-on
            className="mb-5 rounded-lg border border-coral/60 bg-coral/10 px-3 py-2 text-sm font-medium"
          >
            Site em manutenção. Só a equipa o vê.
          </p>
        )}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <Loading className="mx-auto flex max-w-6xl flex-col gap-4 p-8">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </Loading>
      }
    >
      <Workspace>{children}</Workspace>
    </Suspense>
  );
}
