import { Suspense } from "react";

import { Link } from "@/components/link";
import { AvatarUploader } from "@/features/profile/avatar-uploader";
import { BadgeChoiceForm } from "@/features/profile/badge-choice-form";
import { ProfileForm } from "@/features/profile/profile-form";
import { ensureProfile } from "@/features/profile/queries";
import { SettingsFallback, SettingsSection } from "@/features/profile/settings-section";
import { usernameLockedUntil } from "@/features/profile/username";
import { heldBadges, shownBadge } from "@/lib/badges";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { requireOnboardedUser } from "@/lib/session";

const dayMonth = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long" });

async function Content() {
  const user = await requireOnboardedUser();
  const profile = await ensureProfile(user);
  const lockedUntil = usernameLockedUntil(profile.usernameChangedAt, new Date());
  const held = heldBadges(
    (await db().userBadge.findMany({ where: { userId: user.id }, select: { badgeKey: true } })).map(
      (badge) => badge.badgeKey,
    ),
  );

  return (
    <>
      <SettingsSection title="Fotografia">
        <AvatarUploader
          name={user.name}
          image={user.image}
          enabled={Boolean(env().UPLOADTHING_TOKEN)}
        />
      </SettingsSection>
      <SettingsSection
        title="Perfil público"
        lead="O que qualquer pessoa vê quando abre o seu perfil."
      >
        <ProfileForm
          usernameLockedUntil={lockedUntil ? dayMonth.format(lockedUntil) : undefined}
          defaults={{
            name: user.name,
            username: profile.username,
            headline: profile.headline ?? "",
            bio: profile.bio ?? "",
            websiteUrl: profile.websiteUrl ?? "",
            githubUrl: profile.githubUrl ?? "",
            linkedinUrl: profile.linkedinUrl ?? "",
            showLocation: profile.showLocation,
          }}
        />
        <p className="mt-5 text-sm text-muted-foreground">
          <Link
            href={`/@${profile.username}`}
            className="font-medium text-foreground underline underline-offset-4"
          >
            Ver o meu perfil público
          </Link>
        </p>
      </SettingsSection>
      {held.length > 0 && (
        <SettingsSection
          title="Distintivo junto ao nome"
          lead="O distintivo que aparece ao lado do seu nome no perfil, nos comentários e nos projectos. Os outros continuam no seu perfil."
        >
          <BadgeChoiceForm
            name={user.name}
            held={held}
            shown={shownBadge(held, profile.shownBadge)}
          />
        </SettingsSection>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <Content />
    </Suspense>
  );
}
