import type { Metadata } from "next";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { StatusPage } from "@/components/status-page";
import { LanguageSwitch } from "@/features/i18n/language-switch";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return {
    title: t("Em manutenção · Plura"),
    robots: { index: false, follow: false },
  };
}

/** What everyone but the team sees while the site is closed for maintenance. */
export default async function Maintenance() {
  const t = await getTranslations();

  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-6">
      <div className="flex items-center gap-4 self-center">
        <Logo className="text-2xl" />
        <Suspense fallback={null}>
          <LanguageSwitch />
        </Suspense>
      </div>
      <main className="flex flex-1 items-center">
        <StatusPage code="503" title={t("A Plura está em manutenção")}>
          <p>
            {t(
              "Estamos a fazer uma intervenção no site e voltamos em breve. Nada do que publicou se perde: os projectos, os votos e os comentários ficam como estavam.",
            )}
          </p>
          <p className="mt-3 text-sm">
            {t("Experimente recarregar a página daqui a alguns minutos.")}
          </p>
        </StatusPage>
      </main>
    </div>
  );
}
