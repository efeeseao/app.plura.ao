"use client";

import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { useTranslations } from "@/features/i18n/use-translations";

/**
 * Beside a project's name in an ordinary list, while it is also in the
 * featured spaces. It changes nothing about the project's place in the list.
 */
export function FeaturedMark() {
  const t = useTranslations();
  return (
    <span
      data-featured-mark
      title={t(
        "Este projecto paga para aparecer nos espaços de destaque. A posição nesta lista não muda.",
      )}
      className="inline-flex items-center gap-1 rounded-full bg-coral px-2 py-0.5 align-middle text-[0.6875rem] font-bold tracking-wide whitespace-nowrap text-navy uppercase"
    >
      <HugeiconsIcon icon={StarIcon} className="size-3" strokeWidth={2.5} aria-hidden="true" />
      {t("Em destaque")}
      <span className="sr-only">{t(", patrocinado")}</span>
    </span>
  );
}
