"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/project-badges/components/project-badge-celebration-view.tsx,
 * AGPL-3.0-only. See NOTICE.md.
 */

import { ChartBarLineIcon, LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import confetti from "canvas-confetti";
import { Dialog } from "radix-ui";
import { type CSSProperties, useEffect, useState } from "react";

import { DOCK_IMPACT_MS, DockReveal } from "@/components/badge/dock-reveal";
import { Link } from "@/components/link";
import { ProjectPlaque } from "@/components/project-plaque/project-plaque";
import { plaquePeriodLabel } from "@/components/project-plaque/shared";
import { buttonVariants } from "@/components/ui/button";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import { prefersReducedMotion } from "@/lib/motion";
import {
  type ProjectBadgeAward,
  projectBadgeCatalog,
  type ProjectBadgeKey,
} from "@/lib/project-badges";
import { cn } from "@/lib/utils";

/**
 * Each plaque's signature colour, taken from its enamel panel in
 * project-plaque.tsx, for the shockwave and the card's tint.
 */
const plaqueTints: Record<ProjectBadgeKey, string> = {
  "weekly-top-1": "#F2BC45",
  "weekly-top-3": "#AAB4C3",
  "weekly-top-10": "#C97C3F",
  "upvotes-10": "#8A93A6",
  "upvotes-50": "#2F466F",
  "upvotes-100": "#8DBF3B",
  "upvotes-500": "#A78BFA",
  "staff-pick": "#FF795F",
  "project-of-month": "#CC092F",
  pioneer: "#8A939E",
};

const plaqueProps = (award: ProjectBadgeAward) => ({
  kind: award.key,
  period: award.period,
  rank: award.rank ?? undefined,
  number: award.key === "pioneer" ? (award.rank ?? undefined) : undefined,
});

const CONFETTI_Z = 1400;

/**
 * The party around the landing: cannons from both sides of the screen. The
 * plaque's own burst comes from DockReveal.
 * Returns a cleanup that cancels anything still scheduled.
 */
function celebrateScreen(tint: string) {
  if (prefersReducedMotion()) {
    return () => undefined;
  }
  const colors = [tint, "#b9e769", "#17243a", "#ffcb00", "#cc092f", "#ffffff"];
  const volleys = [
    [0, 55],
    [200, 30],
  ] as const;

  // Side cannons, a second volley right behind the first.
  const timers = volleys.map(([ms, particleCount]) =>
    window.setTimeout(() => {
      const shared = { particleCount, spread: 55, startVelocity: 55, colors, zIndex: CONFETTI_Z };
      void confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.8 } });
      void confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.8 } });
    }, DOCK_IMPACT_MS + ms),
  );

  return () => {
    timers.forEach((timer) => {
      window.clearTimeout(timer);
    });
  };
}

/** Start time for the parts that follow the plaque's landing. */
const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

interface ProjectBadgeCelebrationViewProps {
  award: ProjectBadgeAward;
  open: boolean;
  onClose: () => void;
  /** The project's page and its statistics; each button only shows when given. */
  projectHref?: string;
  statsHref?: string;
  /** "2 de 3" when several are queued. */
  position?: { index: number; total: number };
}

/**
 * The full-screen moment for a project achievement, shaped like onboarding's
 * "Encaixe": the plaque spins in large, the project's logo appears, the plaque
 * lands on its corner, then a small card names the achievement. It only
 * draws; the caller decides what closing does (mark as seen, or nothing in a
 * preview).
 */
export function ProjectBadgeCelebrationView({
  award,
  open,
  onClose,
  projectHref,
  statsHref,
  position,
}: ProjectBadgeCelebrationViewProps) {
  const t = useTranslations();
  const locale = useLocale();
  const badge = projectBadgeCatalog[award.key];
  const tint = plaqueTints[award.key];
  const period = plaquePeriodLabel(award.period, locale);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const cancel = celebrateScreen(tint);
    return () => {
      cancel();
      confetti.reset();
    };
  }, [open, tint]);

  const logo = (
    <span className="flex size-24 items-center justify-center overflow-hidden rounded-3xl border bg-muted text-3xl font-semibold text-muted-foreground">
      {award.project.logoUrl && !logoFailed ? (
        // A project logo can come from any host, so next/image cannot be configured for it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={award.project.logoUrl}
          alt=""
          className="size-full object-cover"
          onError={() => {
            setLogoFailed(true);
          }}
        />
      ) : (
        award.project.name.charAt(0).toUpperCase()
      )}
    </span>
  );

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1300] bg-background/75 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[1300] flex overflow-y-auto px-4 py-10 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0"
          style={{ "--badge-tint": tint } as CSSProperties}
        >
          <div className="m-auto flex w-full max-w-md flex-col items-center text-center">
            <Dialog.Title className="sr-only">
              {t`${award.project.name} ganhou a conquista ${t(badge.name)}`}
            </Dialog.Title>

            <p
              className="mb-8 animate-in text-xs font-semibold tracking-wide uppercase duration-500 fade-in-0 [animation-fill-mode:backwards]"
              style={{ color: `color-mix(in oklab, ${tint} 65%, var(--foreground))` }}
            >
              {t("Nova conquista do projecto")}
              {position && position.total > 1 ? (
                <> · {t`${position.index} de ${position.total}`}</>
              ) : (
                ""
              )}
            </p>

            <DockReveal
              tint={tint}
              confettiZIndex={CONFETTI_Z}
              label={t("Ver outra vez")}
              piece={<ProjectPlaque {...plaqueProps(award)} className="size-full" />}
            >
              {logo}
            </DockReveal>

            <h2
              className="mt-6 animate-in font-heading text-2xl font-extrabold tracking-tight text-balance duration-500 fade-in-0 [animation-fill-mode:backwards] slide-in-from-bottom-2 sm:text-3xl"
              style={after(1450)}
            >
              {award.project.name}
            </h2>

            <div
              className="badge-reveal-card badge-reveal-card--strong mt-6 flex w-full animate-in items-center gap-4 rounded-xl border px-4 py-4 text-left duration-500 fade-in-0 zoom-in-95 [animation-fill-mode:backwards]"
              style={{ ...after(DOCK_IMPACT_MS - 150), "--badge-tint": tint } as CSSProperties}
            >
              <span
                className="plaque-intro shrink-0"
                style={{ "--plaque-intro-delay": `${DOCK_IMPACT_MS}ms` } as CSSProperties}
              >
                <ProjectPlaque {...plaqueProps(award)} className="size-20" />
              </span>
              <div className="min-w-0">
                <p className="badge-reveal__eyebrow text-xs font-semibold tracking-wide uppercase">
                  {period ?? t("Conquista")}
                </p>
                <p className="mt-1 text-base font-semibold">{t(badge.name)}</p>
                <p className="mt-1 text-sm text-pretty text-muted-foreground">
                  {t(badge.description)}
                </p>
              </div>
            </div>

            <div
              className="mt-8 flex w-full animate-in flex-col gap-2 duration-500 fade-in-0 [animation-fill-mode:backwards] slide-in-from-bottom-2 sm:flex-row sm:justify-center"
              style={after(DOCK_IMPACT_MS + 600)}
            >
              {projectHref && (
                <Link href={projectHref} onClick={onClose} className={buttonVariants()}>
                  <HugeiconsIcon icon={LinkSquare02Icon} />
                  {t("Ver projecto")}
                </Link>
              )}
              {statsHref && (
                <Link
                  href={statsHref}
                  onClick={onClose}
                  className={buttonVariants({ variant: "outline" })}
                >
                  <HugeiconsIcon icon={ChartBarLineIcon} />
                  {t("Ver estatísticas")}
                </Link>
              )}
              <Dialog.Close
                className={cn(buttonVariants({ variant: projectHref ? "ghost" : "default" }))}
              >
                {position && position.index < position.total ? t("Seguinte") : t("Continuar")}
              </Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
