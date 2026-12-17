import type { Metadata } from "next";

import { Logo } from "@/components/brand/logo";
import { StatusPage } from "@/components/status-page";

export const metadata: Metadata = {
  title: "Em manutenção · Plura",
  robots: { index: false, follow: false },
};

/** What everyone but the team sees while the site is closed for maintenance. */
export default function Maintenance() {
  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-6">
      <div className="self-center">
        <Logo className="text-2xl" />
      </div>
      <main className="flex flex-1 items-center">
        <StatusPage code="503" title="A Plura está em manutenção">
          <p>
            Estamos a fazer uma intervenção no site e voltamos em breve. Nada do que publicou se
            perde: os projectos, os votos e os comentários ficam como estavam.
          </p>
          <p className="mt-3 text-sm">Experimente recarregar a página daqui a alguns minutos.</p>
        </StatusPage>
      </main>
    </div>
  );
}
