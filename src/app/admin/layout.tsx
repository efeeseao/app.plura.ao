import { type Metadata } from "next";
import { Suspense } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AdminNav } from "@/features/admin/admin-nav";
import { adminCounts } from "@/features/admin/queries";
import { roleLabel } from "@/features/admin/rules";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

async function Nav() {
  const user = await requireStaff();
  const counts = await adminCounts();
  const admin = user.role === "admin";
  return (
    <>
      <p className="mb-3 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {roleLabel(user.role)}
      </p>
      <AdminNav
        items={[
          { href: "/admin", label: "Resumo" },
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
            fallback={<div aria-hidden="true" className="h-40 animate-pulse rounded-xl bg-muted" />}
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
