"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/onboarding/components/onboarding-success/onboarding-success.tsx,
 * AGPL-3.0-only. See NOTICE.md.
 *
 * Changed for Plura: it only draws. The user, the links and what happens when
 * a badge has been shown all come in as props, so the onboarding flow can wire
 * it to the session and the database when it exists.
 */

import { Add01Icon, Compass01Icon, Tick02Icon, UserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import confetti from "canvas-confetti";
import { useEffect, useState } from "react";

import { BadgeMedal } from "@/components/badge/badge-medal";
import { BadgeReveal } from "@/components/badge/badge-reveal";
import { badgeTints } from "@/components/badge/badge-tints";
import { DOCK_IMPACT_MS, DockReveal } from "@/components/badge/dock-reveal";
import { getRevealVariant, type RevealVariant } from "@/components/badge/reveal-variants";
import { Link } from "@/components/link";
import { buttonVariants } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";
import { type BadgeKey } from "@/lib/badges";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface OnboardingResult {
  /** In the question's order; the first one picks the welcome message. */
  profileResponses: string[];
  objectiveResponses: string[];
  membershipNumber?: number;
  /** Badges earned by joining (the founding-member ones). */
  badges?: BadgeKey[];
}

const messages: Record<string, string> = {
  student: "Aprenda com quem já está a construir e mostre ao mundo o que anda a criar.",
  "technology-professional":
    "O seu talento faz falta. Mostre o que constrói e encontre com quem construir a seguir.",
  founder: "Todo o grande produto começou pequeno. Partilhe o seu e encontre quem o apoie.",
  investor: "Os próximos grandes produtos de Angola estão aqui. Descubra-os primeiro.",
  company: "Mostre o que a sua empresa constrói e encontre talento e parceiros.",
  institution: "Dê visibilidade ao que a sua instituição apoia e chegue a quem está a construir.",
};

const BADGE_DELAY_MS = 550;

const COLORS = ["#b9e769", "#17243a", "#ffcb00", "#cc092f", "#ffffff"];

/**
 * The confetti for each reveal variant, timed to its animation. The badge
 * card's entry starts ~550ms in (see BADGE_DELAY_MS).
 */
function celebrate(reveal: RevealVariant, hasBadge: boolean): number[] {
  if (prefersReducedMotion() || reveal === "calm") {
    return [];
  }
  const fire = (options: confetti.Options) => {
    void confetti({ colors: COLORS, ...options });
  };
  if (reveal === "drop" && hasBadge) {
    // A burst out of the impact point, where the medal hits the card.
    return [
      window.setTimeout(() => {
        fire({
          particleCount: 120,
          spread: 360,
          startVelocity: 28,
          gravity: 0.9,
          scalar: 0.9,
          origin: { y: 0.55 },
        });
      }, BADGE_DELAY_MS + 470),
    ];
  }
  // The dock fires its own burst from the avatar's corner.
  if (reveal === "dock" && hasBadge) {
    return [];
  }
  fire({ particleCount: 70, angle: 60, spread: 65, startVelocity: 55, origin: { x: 0, y: 0.75 } });
  fire({ particleCount: 70, angle: 120, spread: 65, startVelocity: 55, origin: { x: 1, y: 0.75 } });
  return [
    window.setTimeout(() => {
      fire({ particleCount: 90, spread: 100, origin: { y: 0.4 } });
    }, 250),
  ];
}

interface OnboardingSuccessProps {
  user: { name?: string | null; image?: string | null };
  result: OnboardingResult;
  /** False while the session is still being refreshed: the links wait. */
  ready: boolean;
  /** Where "explore" and "publish my first project" lead. Each button shows only when given. */
  exploreHref?: string;
  publishHref?: string;
  /** The plain way forward, shown when neither of the two above exists yet. */
  continueHref?: string;
  /** Overrides the stored variant (`?reveal=`). */
  reveal?: RevealVariant;
  /** Called once with the badges revealed here, so they are not celebrated again. */
  onBadgesSeen?: (badges: BadgeKey[]) => void;
  /** Called when a next step is chosen, with whether it was the suggested one. */
  onNextStep?: (step: "publish" | "explore", suggested: boolean) => void;
}

/** The end of onboarding: a welcome, and the badge the person earned by joining. */
export function OnboardingSuccess({
  user,
  result,
  ready,
  exploreHref,
  publishHref,
  continueHref,
  reveal: forcedReveal,
  onBadgesSeen,
  onNextStep,
}: OnboardingSuccessProps) {
  const t = useTranslations();
  const firstName = user.name?.split(" ")[0];
  const wantsToLaunch = result.objectiveResponses.includes("launch-product");
  // A dead photo URL would otherwise show the browser's broken-image icon.
  const [imageFailed, setImageFailed] = useState(false);

  const earnedBadge = result.badges?.[0];

  const [storedReveal] = useState(getRevealVariant);
  const reveal = forcedReveal ?? storedReveal;

  useEffect(() => {
    const timers = celebrate(reveal, Boolean(earnedBadge));
    return () => {
      timers.forEach((timer) => {
        window.clearTimeout(timer);
      });
      confetti.reset();
    };
  }, [reveal, earnedBadge]);

  const { badges } = result;
  useEffect(() => {
    if (badges?.length) {
      onBadgesSeen?.(badges);
    }
  }, [badges, onBadgesSeen]);

  const linkClass = (primary: boolean) =>
    cn(
      buttonVariants({ size: "lg", variant: primary ? "default" : "outline" }),
      "w-full sm:w-auto",
      !ready && "pointer-events-none opacity-50",
    );
  const explore = exploreHref && (
    <Link
      href={exploreHref}
      aria-disabled={!ready}
      className={linkClass(!wantsToLaunch || !publishHref)}
      onClick={() => onNextStep?.("explore", !wantsToLaunch)}
    >
      <HugeiconsIcon icon={Compass01Icon} />
      {t("Explorar projectos")}
    </Link>
  );
  const publish = publishHref && (
    <Link
      href={publishHref}
      aria-disabled={!ready}
      className={linkClass(wantsToLaunch || !exploreHref)}
      onClick={() => onNextStep?.("publish", wantsToLaunch)}
    >
      <HugeiconsIcon icon={Add01Icon} />
      {t("Publicar o meu primeiro projecto")}
    </Link>
  );

  const avatar = (
    <span className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-muted text-3xl font-semibold text-muted-foreground ring-4 ring-lime ring-offset-4 ring-offset-card">
      {user.image && !imageFailed ? (
        // A profile photo can come from any host, so next/image cannot be configured for it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.image}
          alt=""
          className="size-full object-cover"
          onError={() => {
            setImageFailed(true);
          }}
        />
      ) : firstName ? (
        firstName.charAt(0).toUpperCase()
      ) : (
        <HugeiconsIcon icon={UserIcon} className="size-10" />
      )}
    </span>
  );

  // Variant C: the medal docks on the avatar, so the welcome text waits for
  // the avatar and the card below only names the achievement.
  const docked = reveal === "dock" && earnedBadge ? earnedBadge : null;
  const after = (ms: number) => (docked ? { animationDelay: `${ms}ms` } : undefined);
  const message = messages[result.profileResponses[0] ?? ""];

  return (
    <div className="mx-auto w-full max-w-xl text-center">
      <div className="rounded-2xl border bg-card px-5 py-10 sm:px-10 sm:py-12">
        {docked ? (
          <DockReveal
            tint={badgeTints[docked]}
            piece={<BadgeMedal badgeKey={docked} compact className="size-full" />}
          >
            {avatar}
          </DockReveal>
        ) : (
          <button
            type="button"
            aria-label={t("Celebrar outra vez")}
            onClick={() => celebrate(reveal, false)}
            className="relative mx-auto block animate-in rounded-full duration-500 ease-[cubic-bezier(0.3,1.5,0.5,1)] fade-in-0 outline-none zoom-in-50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {avatar}
            <span className="absolute -right-1 -bottom-1 flex size-8 animate-in items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground delay-300 duration-300 zoom-in-0 [animation-fill-mode:backwards]">
              <HugeiconsIcon icon={Tick02Icon} className="size-4" strokeWidth={3} />
            </span>
          </button>
        )}

        <h1
          className="mt-7 animate-in font-heading text-3xl font-extrabold tracking-tight text-balance delay-150 duration-500 fade-in-0 [animation-fill-mode:backwards] slide-in-from-bottom-2 sm:text-4xl"
          style={after(1450)}
        >
          {t("Boas-vindas")}
          {firstName ? `, ${firstName}` : ""}!
        </h1>
        <p
          className="mx-auto mt-3 max-w-md animate-in text-base leading-7 text-pretty text-muted-foreground delay-250 duration-500 fade-in-0 [animation-fill-mode:backwards] slide-in-from-bottom-2"
          style={after(1600)}
        >
          {t("Já faz parte da comunidade que está a pôr Angola no mapa digital.")}{" "}
          {message && t(message)}
        </p>

        {docked ? (
          <div
            className="mx-auto mt-8 max-w-sm animate-in duration-500 fade-in-0 zoom-in-95 [animation-fill-mode:backwards]"
            style={after(DOCK_IMPACT_MS - 150)}
          >
            <BadgeReveal
              badgeKey={docked}
              membershipNumber={result.membershipNumber}
              delayMs={DOCK_IMPACT_MS - 150}
              variant="compact"
              reveal={reveal}
            />
          </div>
        ) : (
          earnedBadge && (
            <div className="mx-auto mt-24 max-w-sm animate-in delay-300 duration-500 fade-in-0 zoom-in-95 [animation-fill-mode:backwards]">
              <BadgeReveal
                badgeKey={earnedBadge}
                membershipNumber={result.membershipNumber}
                delayMs={BADGE_DELAY_MS}
                variant="card"
                reveal={reveal}
              />
            </div>
          )
        )}

        {/* The suggested action follows the objective picked in onboarding;
            it sits on the right on desktop and on top on a phone. */}
        <div
          className="mt-8 flex animate-in flex-col-reverse justify-center gap-2 delay-400 duration-500 fade-in-0 [animation-fill-mode:backwards] slide-in-from-bottom-2 sm:flex-row"
          style={after(DOCK_IMPACT_MS + 900)}
        >
          {wantsToLaunch ? explore : publish}
          {wantsToLaunch ? publish : explore}
          {!exploreHref && !publishHref && continueHref && (
            <Link href={continueHref} aria-disabled={!ready} className={linkClass(true)}>
              {t("Continuar")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
