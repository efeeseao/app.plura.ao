"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/brand/brand-demos.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { Add01Icon, MinusSignIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode, useRef, useState } from "react";

import { Logo } from "@/components/brand/logo";
import {
  FavoriteHeart,
  type FavoriteHeartHandle,
} from "@/components/favorite-heart/favorite-heart";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { SparkBurst, type SparkBurstHandle } from "@/components/spark-burst/spark-burst";
import { Button } from "@/components/ui/button";
import { VoteButton } from "@/components/vote-button/vote-button";
import { useTranslations } from "@/features/i18n/use-translations";

function DemoCard({
  title,
  hint,
  spec,
  children,
}: {
  title: string;
  hint: string;
  spec: string;
  children: ReactNode;
}) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      <div className="grid min-h-40 place-items-center border-b bg-background p-6">{children}</div>
      <div className="space-y-1 p-4">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{hint}</p>
        <p className="pt-1 font-mono text-xs text-muted-foreground">{spec}</p>
      </div>
    </article>
  );
}

function VoteDemo() {
  const t = useTranslations();
  const [voted, setVoted] = useState(false);
  return (
    <VoteButton
      title={t("Projecto de exemplo")}
      count={voted ? 43 : 42}
      active={voted}
      onClick={() => {
        setVoted((value) => !value);
      }}
    />
  );
}

function FavoriteDemo() {
  const t = useTranslations();
  const [saved, setSaved] = useState(false);
  const heart = useRef<FavoriteHeartHandle>(null);
  return (
    <Button
      type="button"
      variant="outline"
      className="size-12"
      aria-pressed={saved}
      aria-label={t("Guardar nos favoritos")}
      onClick={() => {
        heart.current?.arm();
        setSaved((value) => !value);
      }}
    >
      <FavoriteHeart ref={heart} active={saved} className="size-5" />
    </Button>
  );
}

function CounterDemo() {
  const t = useTranslations();
  const [count, setCount] = useState(128);
  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("Diminuir")}
        onClick={() => {
          setCount((value) => value - 1);
        }}
      >
        <HugeiconsIcon icon={MinusSignIcon} />
      </Button>
      <RollingNumber
        value={count}
        className="h-9 min-w-16 text-center text-3xl leading-9 font-semibold tabular-nums"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("Aumentar")}
        onClick={() => {
          setCount((value) => value + 1);
        }}
      >
        <HugeiconsIcon icon={Add01Icon} />
      </Button>
    </div>
  );
}

function SparkDemo() {
  const t = useTranslations();
  const sparks = useRef<SparkBurstHandle>(null);
  return (
    <Button
      type="button"
      variant="outline"
      className="relative overflow-visible"
      onClick={() => sparks.current?.burst()}
    >
      <HugeiconsIcon icon={SparklesIcon} />
      {t("Lançar faíscas")}
      <SparkBurst ref={sparks} count={10} distance={34} />
    </Button>
  );
}

export function MotionShowcase() {
  const t = useTranslations();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <DemoCard
        title={t("O elo que respira")}
        hint={t(
          "Passe o rato no logótipo: os módulos afastam-se, o elo encolhe e tudo volta ao lugar.",
        )}
        spec="500ms · cubic-bezier(0.3, 1.5, 0.5, 1)"
      >
        <Logo interactive className="cursor-default text-5xl" />
      </DemoCard>
      <DemoCard
        title={t("Apoiar")}
        hint={t("A seta salta, saem faíscas, o botão fica Lime e o número rola para cima.")}
        spec="500ms · cubic-bezier(0.3, 1.6, 0.5, 1)"
      >
        <VoteDemo />
      </DemoCard>
      <DemoCard
        title={t("Guardar")}
        hint={t("O coração encolhe, estoura e enche-se de Coral. Desligar é só um toque.")}
        spec="pop 450ms · press 200ms · ease-out"
      >
        <FavoriteDemo />
      </DemoCard>
      <DemoCard
        title={t("Número rolante")}
        hint={t("Sobe quando cresce, desce quando diminui. Ao carregar a página, não anima.")}
        spec="350ms · cubic-bezier(0.3, 1.4, 0.5, 1)"
      >
        <CounterDemo />
      </DemoCard>
      <DemoCard
        title={t("Faíscas")}
        hint={t("Anel de pontos na cor actual. Usado no apoio e no favorito.")}
        spec="500ms · cubic-bezier(0.2, 0.7, 0.3, 1)"
      >
        <SparkDemo />
      </DemoCard>
    </div>
  );
}
