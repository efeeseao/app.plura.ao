"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/brand/brand-demos.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { PartyIcon, RefreshIcon, UserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type CSSProperties, useState } from "react";

import { BadgeMedal } from "@/components/badge/badge-medal";
import { BadgeReveal } from "@/components/badge/badge-reveal";
import { ProfileBadge } from "@/components/badge/profile-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTranslations } from "@/features/i18n/use-translations";
import { badgeDefinitions, type BadgeKey } from "@/lib/badges";

const ranges: Record<BadgeKey, string> = {
  founder: "Atribuído pela equipa",
  maintainer: "Atribuído pela equipa",
  "founding-gold": "Membros #2 a #10",
  "founding-silver": "Membros #11 a #50",
  "founding-stone": "Membros #51 a #100",
};

export function BadgeShowcase() {
  const t = useTranslations();
  const [run, setRun] = useState(0);
  const [revealing, setRevealing] = useState<BadgeKey | null>(null);

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <p className="text-sm text-muted-foreground">{t("Cinco materiais, um por conquista.")}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setRun((value) => value + 1);
            }}
          >
            <HugeiconsIcon icon={RefreshIcon} />
            {t("Reproduzir entrada")}
          </Button>
        </div>
        <div key={run} className="grid grid-cols-2 lg:grid-cols-5">
          {badgeDefinitions.map((badge, index) => (
            <article
              key={badge.key}
              className="badge-hover badge-intro flex flex-col items-center justify-between gap-4 border-b p-5 text-center [perspective:700px] odd:border-r lg:border-r lg:border-b-0 lg:last:border-r-0"
              style={{ "--badge-intro-delay": `${index * 140}ms` } as CSSProperties}
            >
              <BadgeMedal badgeKey={badge.key} className="size-28 sm:size-32" />
              <div>
                <h3 className="font-semibold">{t(badge.name)}</h3>
                <p className="text-sm text-muted-foreground">{t(badge.material)}</p>
                <p className="mt-1 text-xs font-medium">{t(ranges[badge.key])}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onClick={() => {
                    setRevealing(badge.key);
                  }}
                >
                  <HugeiconsIcon icon={PartyIcon} />
                  {t("Revelação")}
                  <span className="sr-only">{t` de ${t(badge.name)}`}</span>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center">
        <div>
          <h3 className="font-semibold">{t("Escala real")}</h3>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
            {t(
              "Junto ao avatar e ao nome, a medalha perde estrelas, louros, o grafo de commits e os algarismos 10/50/100. Ficam apenas a forma e o material; ao passar o cursor ou focar com o teclado, aparecem o nome, o material e, quando aplicável, o número de membro.",
            )}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 rounded-xl border bg-card px-5 py-7 sm:grid-cols-5">
          {badgeDefinitions.map((badge) => (
            <div key={badge.key} className="flex flex-col items-center gap-3">
              <span className="relative size-14">
                <span className="flex size-full items-center justify-center rounded-full border bg-muted text-muted-foreground">
                  <HugeiconsIcon icon={UserIcon} className="size-6" />
                </span>
                <ProfileBadge
                  badgeKey={badge.key}
                  membershipNumber={7}
                  className="absolute -right-2 -bottom-2 size-7"
                />
              </span>
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                Ana
                <ProfileBadge
                  badgeKey={badge.key}
                  membershipNumber={7}
                  tooltip={false}
                  className="size-5"
                />
              </span>
            </div>
          ))}
        </div>
      </div>

      <Dialog
        open={revealing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevealing(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-sm" showCloseButton={false}>
          <DialogTitle className="sr-only">{t("Novo distintivo")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("Pré-visualização do momento em que alguém ganha um distintivo.")}
          </DialogDescription>
          {revealing && (
            <div className="pt-4">
              <BadgeReveal badgeKey={revealing} membershipNumber={7} delayMs={250} />
              <Button
                type="button"
                className="mt-6 w-full"
                onClick={() => {
                  setRevealing(null);
                }}
              >
                {t("Continuar")}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
