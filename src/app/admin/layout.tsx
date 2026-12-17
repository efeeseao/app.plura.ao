import { type Metadata } from "next";
import { Suspense } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Loading, Skeleton } from "@/components/skeleton";
import { AdminNav } from "@/features/admin/admin-nav";
import { adminCounts } from "@/features/admin/queries";
import { roleLabel } from "@/features/admin/rules";
import { maintenanceIsOn } from "@/features/admin/settings";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

async function Nav() {
  const user = await requireStaff();
  const [counts, maintenance] = await Promise.all([adminCounts(), maintenanceIsOn()]);
  const admin = user.role === "admin";
  return (
    <>
      {maintenance && (
        <p
          data-maintenance-on
          className="mb-4 rounded-lg border border-coral/60 bg-coral/10 px-3 py-2 text-sm font-medium"
        >
          Site em manutenção: só a equipa o vê.
        </p>
      )}
      <p className="mb-3 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {roleLabel(user.role)}
      </p>
      <AdminNav
        items={[
          { href: "/admin", label: "Resumo" },
          { href: "/admin/numeros", label: "Números" },
          { href: "/admin/revisao", label: "Fila de revisão", count: counts.queue },
          { href: "/admin/anuncios", label: "Anúncios", count: counts.announcements },
          { href: "/admin/denuncias", label: "Denúncias", count: counts.targetReports },
          { href: "/admin/comentarios", label: "Comentários", count: counts.reports },
          ...(admin
            ? [
                { href: "/admin/projectos", label: "Projectos e votos" },
                { href: "/admin/utilizadores", label: "Utilizadores" },
                { href: "/admin/destaques", label: "Destaques", count: counts.features },
                { href: "/admin/publicidade", label: "Publicidade" },
                { href: "/admin/convites", label: "Convites" },
                { href: "/admin/lista-de-espera", label: "Lista de espera" },
              ]
            : []),
          { href: "/admin/registo", label: "Registo de acções" },
        ]}
      />
    </>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside>
          <Suspense
            fallback={
              <Loading className="flex flex-col gap-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-8 w-full rounded-lg" />
                ))}
              </Loading>
            }
          >
            <Nav />
          </Suspense>
        </aside>
        <div>{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
