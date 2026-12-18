"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/brand/brand-project-badges.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { RefreshIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type CSSProperties, useState } from "react";

import {
  type PlaqueRibbonStyle,
  ProjectPlaque,
  type ProjectPlaqueKind,
} from "@/components/project-plaque/project-plaque";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";
import { cn } from "@/lib/utils";

type Chip = "auto" | "manual" | "repeat";

interface PlaqueEntry {
  kind: ProjectPlaqueKind;
  name: string;
  rule: string;
  chips: Chip[];
  period?: string;
  rank?: number;
  number?: number;
}

const groups: { title: string; entries: PlaqueEntry[] }[] = [
  {
    title: "Ranking semanal · o material diz o nível, o número diz a posição",
    entries: [
      {
        kind: "weekly-top-1",
        name: "1º da semana",
        rule: "Primeiro lugar no fecho da semana. Ouro maciço e um 1º grande; a coroa só cai sobre o número ao passar o rato ou tocar.",
        chips: ["auto", "repeat"],
        period: "2026-W46",
      },
      {
        kind: "weekly-top-3",
        name: "Top 3 da semana",
        rule: "2º ou 3º lugar. O número mostra a posição exacta.",
        chips: ["auto", "repeat"],
        period: "2026-W44",
        rank: 2,
      },
      {
        kind: "weekly-top-10",
        name: "Top 10 da semana",
        rule: "Do 4º ao 10º lugar no fecho da semana.",
        chips: ["auto", "repeat"],
        period: "2026-W41",
        rank: 7,
      },
    ],
  },
  {
    title: "Apoios · marcos acumulados, ganhos uma vez",
    entries: [
      {
        kind: "upvotes-10",
        name: "10 apoios",
        rule: "Os primeiros apoios da comunidade, em Soft Ivory.",
        chips: ["auto"],
      },
      {
        kind: "upvotes-50",
        name: "50 apoios",
        rule: "Esmalte Midnight Blue, a cor de base da marca.",
        chips: ["auto"],
      },
      {
        kind: "upvotes-100",
        name: "100 apoios",
        rule: "Electric Lime com moldura dourada.",
        chips: ["auto"],
      },
      {
        kind: "upvotes-500",
        name: "500 apoios",
        rule: "Holográfica, com aura animada. O marco mais raro.",
        chips: ["auto"],
      },
    ],
  },
  {
    title: "Distinções",
    entries: [
      {
        kind: "staff-pick",
        name: "Escolha da equipa",
        rule: "Destaque editorial da equipa da Plura, em Coral.",
        chips: ["manual"],
      },
      {
        kind: "project-of-month",
        name: "Projecto do mês",
        rule: "O número do mês sobre a bandeira de Angola: vermelho e preto, com a estrela e a roda dentada em amarelo. Ao passar o rato, a roda gira.",
        chips: ["manual", "repeat"],
        period: "2026-11",
      },
      {
        kind: "pioneer",
        name: "Pioneiro",
        rule: "Um dos primeiros 50 projectos lançados na Plura.",
        chips: ["auto"],
        number: 12,
      },
    ],
  },
];

const chipStyles: Record<Chip, { label: string; className: string }> = {
  auto: { label: "Automático", className: "bg-lime/50 text-foreground dark:bg-lime/25" },
  manual: { label: "Manual", className: "bg-coral/25 text-foreground" },
  repeat: { label: "Repetível", className: "bg-foreground/10 text-foreground" },
};

const anatomy = [
  ["Forma", "Quadrado com cantos a 22%, como o ícone da aplicação."],
  ["Selo", "O símbolo da Plura, carimbado no topo de todas as placas."],
  [
    "Fita",
    "Leva o período em que a placa foi ganha. Há três versões em comparação no selector acima.",
  ],
  [
    "Bandeira",
    "Vermelho sobre preto, com o amarelo no meio. A bandeira inteira fica só para o projecto do mês; nas outras placas aparece apenas na fita.",
  ],
] as const;

const ribbonOptions: { value: PlaqueRibbonStyle; label: string; hint: string }[] = [
  {
    value: "flag",
    label: "Bandeira",
    hint: "Vermelha, com o pé amarelo e preto, em todas as placas.",
  },
  {
    value: "white",
    label: "Branca",
    hint: "Papel e tinta, como a marca. O símbolo e o material dão a cor.",
  },
  {
    value: "material",
    label: "Cor do material",
    hint: "Cada placa com a fita que combina com o seu esmalte.",
  },
];

function RibbonPicker({
  value,
  onChange,
}: {
  value: PlaqueRibbonStyle;
  onChange: (value: PlaqueRibbonStyle) => void;
}) {
  const t = useTranslations();
  return (
    <div
      role="radiogroup"
      aria-label={t("Versão da fita")}
      className="inline-flex rounded-lg border bg-background p-0.5"
    >
      {ribbonOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => {
            onChange(option.value);
          }}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            value === option.value && "bg-foreground text-background hover:text-background",
          )}
        >
          {t(option.label)}
        </button>
      ))}
    </div>
  );
}

const introDelays = new Map(
  groups.flatMap((group) => group.entries).map((entry, index) => [entry.kind, index * 90]),
);

export function PlaqueShowcase() {
  const t = useTranslations();
  const [run, setRun] = useState(0);
  const [ribbon, setRibbon] = useState<PlaqueRibbonStyle>("flag");
  const hint = ribbonOptions.find((option) => option.value === ribbon)?.hint;

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-sm font-medium">{t("Fita")}</span>
            <RibbonPicker value={ribbon} onChange={setRibbon} />
            <p className="text-sm text-muted-foreground">{hint && t(hint)}</p>
          </div>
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
        <div key={run} className="space-y-2 p-4 sm:p-6">
          {groups.map((group) => (
            <div key={t(group.title)}>
              <p className="mt-4 mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase first:mt-0">
                {t(group.title)}
              </p>
              <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
                {group.entries.map((entry) => (
                  <li
                    key={entry.kind}
                    className="plaque-intro flex flex-col items-center gap-1 rounded-xl border bg-background px-4 pt-6 pb-4 text-center"
                    style={
                      {
                        "--plaque-intro-delay": `${introDelays.get(entry.kind) ?? 0}ms`,
                      } as CSSProperties
                    }
                  >
                    <ProjectPlaque
                      kind={entry.kind}
                      period={entry.period}
                      rank={entry.rank}
                      number={entry.number}
                      ribbon={ribbon}
                    />
                    <h3 className="mt-3 font-semibold">{t(entry.name)}</h3>
                    <p className="text-sm text-muted-foreground">{t(entry.rule)}</p>
                    <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                      {entry.chips.map((chip) => (
                        <span
                          key={chip}
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            chipStyles[chip].className,
                          )}
                        >
                          {t(chipStyles[chip].label)}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <dl className="divide-y border-y">
        {anatomy.map(([term, text]) => (
          <div key={t(term)} className="grid grid-cols-[7rem_1fr] gap-4 py-3.5">
            <dt className="font-semibold">{t(term)}</dt>
            <dd className="text-sm leading-6 text-muted-foreground">{t(text)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
