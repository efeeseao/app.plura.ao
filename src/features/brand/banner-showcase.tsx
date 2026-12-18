"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/brand/brand-project-badges.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { Cancel01Icon, Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import {
  type EmbedBannerKind,
  ProjectEmbedBanner,
} from "@/components/project-plaque/project-embed-banner";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import { cn } from "@/lib/utils";

const samples: {
  kind: EmbedBannerKind;
  name: string;
  period?: string;
  rank?: number;
  count?: number;
}[] = [
  { kind: "featured", name: "Publicado" },
  { kind: "upvotes", name: "Apoios ao vivo", count: 128 },
  { kind: "weekly-top-1", name: "1º da semana", period: "2026-W46" },
  { kind: "weekly-top-3", name: "Top 3", period: "2026-W44", rank: 2 },
  { kind: "weekly-top-10", name: "Top 10", period: "2026-W41", rank: 7 },
  { kind: "staff-pick", name: "Escolha da equipa" },
  { kind: "project-of-month", name: "Projecto do mês", period: "2026-11" },
];

const embedSnippet = (
  alt: string,
  projectPath: string,
) => `<a href="https://plura.example${projectPath}" target="_blank" rel="noopener">
  <img src="https://plura.example/embed/o-meu-projecto.svg?type=upvotes&theme=light"
       alt="${alt}" width="250" height="54" />
</a>`;

const rules = [
  { ok: true, text: "Ligar sempre à página do projecto na Plura." },
  { ok: true, text: "Usar 250 × 54 px. Nunca abaixo de 200 px de largura." },
  { ok: true, text: "Escolher o tema conforme o fundo do site." },
  { ok: false, text: "Recolorir, cortar a bandeira ou trocar a letra." },
  {
    ok: false,
    text: "Mostrar uma conquista que o projecto não ganhou. Os banners de prémio só existem para quem tem a placa.",
  },
];

export function BannerShowcase() {
  const t = useTranslations();
  const locale = useLocale();
  const snippet = embedSnippet(
    t("Apoie o meu projecto na Plura"),
    locale === "en" ? "/en/projectos/o-meu-projecto" : "/projectos/o-meu-projecto",
  );
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2">
        {(["light", "dark"] as const).map((theme) => (
          <div
            key={theme}
            className={cn(
              "rounded-xl border p-5",
              theme === "light"
                ? "border-navy/10 bg-white text-navy"
                : "border-white/10 bg-[#0f1929] text-ivory",
            )}
          >
            <p className="mb-4 text-xs font-medium opacity-70">
              {theme === "light" ? t("Tema claro") : t("Tema escuro")}
            </p>
            <ul className="grid gap-4">
              {samples.map((sample) => (
                <li
                  key={sample.kind}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5"
                >
                  <ProjectEmbedBanner
                    locale={locale}
                    kind={sample.kind}
                    theme={theme}
                    period={sample.period}
                    rank={sample.rank}
                    count={sample.count}
                    className="h-auto w-[250px] max-w-full"
                  />
                  <span className="text-xs opacity-70">{t(sample.name)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 overflow-hidden rounded-xl border">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
            <p className="text-sm font-medium">{t("Código para o site do projecto")}</p>
            <Button type="button" variant="ghost" size="sm" onClick={copy}>
              <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} />
              <span aria-live="polite">{copied ? t("Copiado") : t("Copiar")}</span>
            </Button>
          </div>
          <pre className="overflow-x-auto bg-muted/50 p-4 text-xs leading-5">
            <code className="font-mono">{snippet}</code>
          </pre>
          <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
            {t("Endereço de exemplo: o domínio da Plura ainda está por definir.")}
          </p>
        </div>
        <ul className="space-y-2.5 text-sm">
          {rules.map((rule) => (
            <li key={t(rule.text)} className="flex items-start gap-2">
              <HugeiconsIcon
                icon={rule.ok ? Tick02Icon : Cancel01Icon}
                className={cn("mt-0.5 size-4 shrink-0", !rule.ok && "text-destructive")}
                aria-hidden
              />
              <span className={rule.ok ? undefined : "text-muted-foreground"}>
                <span className="sr-only">{rule.ok ? t("Sim: ") : t("Não: ")}</span>
                {t(rule.text)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
