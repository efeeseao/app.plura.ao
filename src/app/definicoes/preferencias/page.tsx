import { redirect } from "next/navigation";
import { Suspense } from "react";

import { NotificationsForm } from "@/features/comments/notifications-form";
import { objectiveValues, profileValues, residenceValues } from "@/features/onboarding/schema";
import { PreferencesForm } from "@/features/profile/preferences-form";
import { ensureProfile } from "@/features/profile/queries";
import { SettingsFallback, SettingsSection } from "@/features/profile/settings-section";
import { countryOptions } from "@/lib/countries";
import { db } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/session";

async function Content() {
  const user = await requireOnboardedUser();
  const answers = await db().onboarding.findUnique({ where: { userId: user.id } });
  if (!answers) {
    redirect("/boas-vindas");
  }
  const residence = residenceValues.find((value) => value === answers.residence) ?? "angola";

  const profile = await ensureProfile(user);

  return (
    <>
      <SettingsSection
        title="Preferências"
        lead="As respostas que deu ao chegar. Mude-as quando a sua situação mudar."
      >
        <PreferencesForm
          countries={countryOptions()}
          defaults={{
            // The columns are plain text: keep only the values the form knows.
            profiles: profileValues.filter((value) => answers.profiles.includes(value)),
            objectives: objectiveValues.filter((value) => answers.objectives.includes(value)),
            residence,
            province: answers.province ?? "",
            country: answers.country ?? "",
            originProvince: answers.originProvince ?? "",
          }}
        />
      </SettingsSection>
      <SettingsSection
        title="Emails sobre comentários"
        lead="A Plura avisa-o por email quando há conversa que lhe diz respeito. Desligue o que não quiser receber."
      >
        <NotificationsForm
          defaults={{ comments: profile.notifyComments, replies: profile.notifyReplies }}
        />
      </SettingsSection>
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
