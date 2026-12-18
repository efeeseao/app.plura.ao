"use client";

/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * web/src/modules/brand/brand-celebrations.tsx, AGPL-3.0-only. See NOTICE.md.
 */

import { ArrowDown01Icon, Cancel01Icon, PlayIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "radix-ui";
import { type ReactNode, useState } from "react";

import { BadgeMedal } from "@/components/badge/badge-medal";
import { ProjectPlaque } from "@/components/project-plaque/project-plaque";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";
import { OnboardingSuccess } from "@/features/onboarding/onboarding-success";
import { ProjectBadgeCelebrationView } from "@/features/project-badges/project-badge-celebration-view";
import {
  projectBadgeCatalog,
  type ProjectBadgeKey,
  projectBadgeKeySchema,
  projectBadgeKeyValues,
  sampleProjectBadgeAward,
} from "@/lib/project-badges";
import { cn } from "@/lib/utils";

/** A celebration moment: a still of its last frame, what it is, how to see it. */
function MomentCard({
  still,
  title,
  children,
  actions,
}: {
  still: ReactNode;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-card">
      <div className="flex h-44 items-center justify-center border-b bg-background">{still}</div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-semibold">{title}</h3>
        <div className="text-sm leading-6 text-pretty text-muted-foreground">{children}</div>
        <div className="mt-auto flex flex-wrap gap-2 pt-2">{actions}</div>
      </div>
    </article>
  );
}

/** The subject with its piece docked in the corner, as the "Encaixe" ends. */
function DockedStill({
  subject,
  piece,
  round,
}: {
  subject: ReactNode;
  piece: ReactNode;
  round: boolean;
}) {
  return (
    <span className="relative block">
      <span
        className={cn(
          "flex size-24 items-center justify-center bg-muted text-3xl font-semibold text-muted-foreground",
          round
            ? "rounded-full ring-4 ring-lime ring-offset-4 ring-offset-background"
            : "rounded-3xl border",
        )}
      >
        {subject}
      </span>
      <span className="absolute -right-1.5 -bottom-1.5 size-10 drop-shadow-md">{piece}</span>
    </span>
  );
}

/** The onboarding welcome screen in a full-screen overlay, as a preview. */
function WelcomePreview({ onClose }: { onClose: () => void }) {
  const t = useTranslations();
  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1300] bg-background/85 backdrop-blur-md" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[1300] flex overflow-y-auto px-4 py-12 outline-none"
        >
          <Dialog.Title className="sr-only">{t("Pré-visualização das boas-vindas")}</Dialog.Title>
          <Dialog.Close
            aria-label={t("Fechar")}
            className="fixed top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full border bg-card hover:bg-muted"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
          </Dialog.Close>
          <div className="m-auto w-full">
            <OnboardingSuccess
              user={{ name: "Ana Paula" }}
              result={{
                profileResponses: ["student"],
                objectiveResponses: ["explore"],
                membershipNumber: 26,
                badges: ["founding-silver"],
              }}
              ready
              reveal="dock"
              exploreHref="/brand#celebracoes"
              publishHref="/brand#celebracoes"
              onNextStep={onClose}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * The full-screen moments that mark an achievement. Each card shows the last
 * frame and opens the real component with sample data: nothing is saved.
 */
export function CelebrationShowcase() {
  const t = useTranslations();
  const [plaque, setPlaque] = useState<ProjectBadgeKey>("staff-pick");
  const [showingProject, setShowingProject] = useState(false);
  const [showingWelcome, setShowingWelcome] = useState(false);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <MomentCard
          title={t("Conquista de projecto")}
          still={
            <DockedStill
              round={false}
              subject="K"
              piece={<ProjectPlaque kind={plaque} className="size-full" />}
            />
          }
          actions={
            <>
              <div className="relative">
                <select
                  aria-label={t("Placa")}
                  value={plaque}
                  onChange={(event) => {
                    setPlaque(projectBadgeKeySchema.parse(event.target.value));
                  }}
                  className="h-8 appearance-none rounded-md border bg-background pr-8 pl-2.5 text-base md:text-sm"
                >
                  {projectBadgeKeyValues.map((key) => (
                    <option key={key} value={key}>
                      {t(projectBadgeCatalog[key].name)}
                    </option>
                  ))}
                </select>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setShowingProject(true);
                }}
              >
                <HugeiconsIcon icon={PlayIcon} />
                {t("Ver celebração")}
                <span className="sr-only">{t(" da conquista de projecto")}</span>
              </Button>
            </>
          }
        >
          {t(
            "Aparece por cima do site, na visita seguinte de quem publicou, quando um projecto seu ganha uma placa. A placa gira em grande, o logótipo aparece e a placa encaixa no canto, com confetti dos lados. O cartão leva a cor da placa.",
          )}
        </MomentCard>

        <MomentCard
          title={t("Boas-vindas · Encaixe")}
          still={
            <DockedStill
              round
              subject="A"
              piece={<BadgeMedal badgeKey="founding-silver" compact className="size-full" />}
            />
          }
          actions={
            <Button
              size="sm"
              onClick={() => {
                setShowingWelcome(true);
              }}
            >
              <HugeiconsIcon icon={PlayIcon} />
              {t("Ver celebração")}
              <span className="sr-only">{t(" de boas-vindas")}</span>
            </Button>
          }
        >
          {t(
            "O fim do registo para quem ganha um distintivo de fundador. A medalha gira no lugar do avatar e encaixa no canto, onde ficava o visto; o cartão por baixo mostra a medalha numerada.",
          )}
        </MomentCard>
      </div>

      <p className="text-sm text-muted-foreground">
        {t(
          "As pré-visualizações usam dados de exemplo e não guardam nada. A conquista de projecto aparece assim a quem publicou, na primeira visita depois de o projecto ganhar uma placa.",
        )}
      </p>

      {showingProject && (
        <ProjectBadgeCelebrationView
          key={plaque}
          award={sampleProjectBadgeAward(plaque)}
          open
          onClose={() => {
            setShowingProject(false);
          }}
        />
      )}
      {showingWelcome && (
        <WelcomePreview
          onClose={() => {
            setShowingWelcome(false);
          }}
        />
      )}
    </div>
  );
}
