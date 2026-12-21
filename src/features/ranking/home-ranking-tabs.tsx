"use client";

import { ChampionIcon, RankingIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tabs } from "radix-ui";
import type { ReactNode } from "react";

import { useTranslations } from "@/features/i18n/use-translations";

const triggerClass =
  "flex min-h-11 items-center justify-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-muted-foreground outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm";

const panelClass =
  "outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=inactive]:hidden";

export function HomeRankingTabs({ current, winners }: { current: ReactNode; winners?: ReactNode }) {
  const t = useTranslations();

  return (
    <section
      id="ranking-semanal"
      aria-label={t("Ranking da semana")}
      className="scroll-mt-6 rounded-2xl border bg-card p-4 sm:p-5"
    >
      {winners ? (
        <Tabs.Root defaultValue="current">
          <Tabs.List
            aria-label={t("Ranking")}
            className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
          >
            <Tabs.Trigger value="current" className={triggerClass}>
              <HugeiconsIcon icon={RankingIcon} className="size-4 shrink-0" aria-hidden />
              {t("Ranking da semana")}
            </Tabs.Trigger>
            <Tabs.Trigger value="winners" className={triggerClass}>
              <HugeiconsIcon icon={ChampionIcon} className="size-4 shrink-0" aria-hidden />
              {t("Últimos vencedores")}
            </Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="current" forceMount className={panelClass}>
            {current}
          </Tabs.Content>
          <Tabs.Content value="winners" forceMount className={panelClass}>
            {winners}
          </Tabs.Content>
        </Tabs.Root>
      ) : (
        current
      )}
    </section>
  );
}
