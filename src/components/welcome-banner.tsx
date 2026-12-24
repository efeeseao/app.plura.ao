"use client";

import { Add01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { LogoMark } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";

export function WelcomeBanner() {
  const t = useTranslations();

  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-6 py-8 text-ivory sm:px-10 sm:py-10 dark:ring-1 dark:ring-border">
      <LogoMark
        className="pointer-events-none absolute -right-16 -bottom-28 -z-10 size-80 text-ivory/10 sm:right-8 sm:size-104"
        mono
      />
      <h1 className="max-w-3xl font-heading text-3xl leading-[1.12] font-extrabold tracking-tight text-balance sm:text-5xl">
        {t("Produtos digitais feitos em Angola e pela diáspora")}
      </h1>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-pretty text-ivory/80">
        {t(
          "Descubra e experimente produtos da comunidade. Publique gratuitamente o seu projecto, encontre testadores e receba feedback.",
        )}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button asChild className="bg-lime text-navy hover:bg-lime/90">
          <Link href="/projectos">
            {t("Explorar projectos")}
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="border-ivory/35 bg-transparent text-ivory hover:border-ivory/60 hover:bg-ivory/10 hover:text-ivory"
        >
          <Link href="/projectos/meus">
            <HugeiconsIcon icon={Add01Icon} aria-hidden />
            {t("Publicar projecto")}
          </Link>
        </Button>
      </div>
    </section>
  );
}
