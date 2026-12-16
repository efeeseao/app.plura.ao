import { Suspense } from "react";

import { DeleteAccountForm } from "@/features/profile/delete-account-form";
import { ensureProfile, hasPassword } from "@/features/profile/queries";
import { SettingsFallback, SettingsSection } from "@/features/profile/settings-section";
import { requireOnboardedUser } from "@/lib/session";

async function Content() {
  const user = await requireOnboardedUser();
  const [profile, withPassword] = await Promise.all([ensureProfile(user), hasPassword(user.id)]);

  return (
    <>
      <SettingsSection title="Email" lead="O email com que entra e onde recebe os avisos da Plura.">
        <p className="font-medium break-all">{user.email}</p>
      </SettingsSection>
      <SettingsSection
        danger
        title="Apagar a conta"
        lead="Apaga o seu perfil, os projectos de que é responsável, as suas respostas, os seus distintivos e as suas sessões. Não pode ser desfeito, e o seu número de membro não volta a ser atribuído."
      >
        <DeleteAccountForm username={profile.username} askPassword={withPassword} />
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
