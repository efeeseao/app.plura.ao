import type { Metadata } from "next";

import { Link } from "@/components/link";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ProjectShell } from "@/features/projects/page-shell";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return { title: t("Página não encontrada · Plura") };
}

export default async function NotFound() {
  const t = await getTranslations();

  return (
    <ProjectShell narrow>
      <StatusPage
        code="404"
        title={t("Esta página não existe")}
        actions={
          <>
            <Button asChild size="lg" className="h-11">
              <Link href="/">{t("Ir para o início")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11">
              <Link href="/projectos">{t("Explorar projectos")}</Link>
            </Button>
          </>
        }
      >
        {t(
          "O endereço pode estar errado, ou a página foi retirada. Verifique o endereço ou procure o que queria a partir do início.",
        )}
      </StatusPage>
    </ProjectShell>
  );
}
