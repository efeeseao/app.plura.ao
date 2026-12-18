"use client";

import { useEffect } from "react";

import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";

/** Shown in place of a page that broke while it was being put together. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations();

  useEffect(() => {
    console.error(error);
  }, [error]);
  // The server's own record of what went wrong carries the same reference.
  const reference =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : undefined;

  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-6">
      <Link href="/" aria-label={t("Plura, página inicial")} className="self-center rounded-sm">
        <Logo className="text-2xl" />
      </Link>
      <main className="flex flex-1 items-center">
        <StatusPage
          code="500"
          title={t("Algo correu mal do nosso lado")}
          actions={
            <>
              <Button
                type="button"
                size="lg"
                className="h-11"
                onClick={() => {
                  retry();
                }}
              >
                {t("Tentar outra vez")}
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11">
                <Link href="/">{t("Ir para o início")}</Link>
              </Button>
            </>
          }
        >
          <p>
            {t(
              "Não foi possível mostrar esta página. O problema é da Plura, não seu: tente outra vez daqui a pouco.",
            )}
          </p>
          {reference && (
            <p className="mt-3 text-sm">
              {t("Se falar com a equipa, indique a referência")}{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
                {reference}
              </code>
              .
            </p>
          )}
        </StatusPage>
      </main>
    </div>
  );
}
