import { ComputerIcon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Suspense } from "react";

import { FormButton } from "@/components/form-button";
import { ListPagination } from "@/components/list-pagination";
import { revokeOtherSessions, revokeSession } from "@/features/profile/actions";
import { ChangePasswordForm } from "@/features/profile/change-password-form";
import { hasPassword, listOpenSessions } from "@/features/profile/queries";
import { SettingsFallback, SettingsSection } from "@/features/profile/settings-section";
import { describeDevice } from "@/features/profile/user-agent";
import { pageNumber, slicePage } from "@/lib/pagination";
import { requireOnboardedUser } from "@/lib/session";

const dateTime = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Luanda",
});

async function Content({ searchParams }: Pick<PageProps<"/definicoes/seguranca">, "searchParams">) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const [withPassword, sessions] = await Promise.all([
    hasPassword(user.id),
    listOpenSessions(user.id),
  ]);
  const devices = sessions
    .map((session) => ({
      id: session.id,
      current: session.id === user.sessionId,
      device: describeDevice(session.userAgent),
      ip: session.ipAddress ?? null,
      lastSeen: session.updatedAt,
    }))
    // This device first; the rest stay in order of last activity.
    .sort((a, b) => Number(b.current) - Number(a.current));

  const result = slicePage(devices, pageNumber(params));

  return (
    <>
      <SettingsSection
        title="Palavra-passe"
        lead={
          withPassword
            ? undefined
            : "A sua conta entra com Google ou GitHub e não tem palavra-passe na Plura."
        }
      >
        {withPassword ? (
          <ChangePasswordForm />
        ) : (
          <p className="text-sm text-muted-foreground">
            Para criar uma, saia e use &quot;Esqueceu-se da palavra-passe?&quot; com o email{" "}
            <span className="font-medium text-foreground">{user.email}</span>.
          </p>
        )}
      </SettingsSection>

      <SettingsSection
        title="Sessões abertas"
        lead="Os dispositivos em que a sua conta está aberta. Termine as que não reconhecer e mude a palavra-passe."
      >
        <ul className="flex flex-col divide-y">
          {result.items.map((session) => (
            <li key={session.id} className="flex items-center gap-3 py-3 first:pt-0">
              <HugeiconsIcon
                icon={session.device.mobile ? SmartPhone01Icon : ComputerIcon}
                className="size-6 shrink-0 text-muted-foreground"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {session.device.label}
                  {session.current && (
                    <span className="ml-2 rounded-full bg-lime/50 px-2 py-0.5 text-xs font-semibold">
                      Este dispositivo
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  Última actividade: {dateTime.format(session.lastSeen)}
                  {session.ip && ` · ${session.ip}`}
                </p>
              </div>
              {!session.current && (
                <form action={revokeSession}>
                  <input type="hidden" name="sessionId" value={session.id} />
                  <FormButton variant="outline" size="sm">
                    Terminar
                    <span className="sr-only"> a sessão em {session.device.label}</span>
                  </FormButton>
                </form>
              )}
            </li>
          ))}
        </ul>
        <ListPagination path="/definicoes/seguranca" params={params} pagination={result} />
        {devices.length > 1 && (
          <form action={revokeOtherSessions} className="mt-4">
            <FormButton variant="outline">Terminar todas as outras sessões</FormButton>
          </form>
        )}
      </SettingsSection>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/definicoes/seguranca">) {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
