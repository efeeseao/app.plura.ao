import { ComputerIcon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Suspense } from "react";

import { FormButton } from "@/components/form-button";
import { ListPagination } from "@/components/list-pagination";
import { linkSignInProvider } from "@/features/auth/actions";
import { MfaCodeForm, StaffMfaSetup } from "@/features/auth/mfa-form";
import { revokeOtherSessions, revokeSession } from "@/features/profile/actions";
import { ChangePasswordForm } from "@/features/profile/change-password-form";
import { hasPassword, listOpenSessions } from "@/features/profile/queries";
import { SettingsFallback, SettingsSection } from "@/features/profile/settings-section";
import { describeDevice } from "@/features/profile/user-agent";
import { enabledProviders } from "@/lib/auth";
import { db } from "@/lib/db";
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
  const providers = enabledProviders();
  const [withPassword, sessions, accounts, mfa] = await Promise.all([
    hasPassword(user.id),
    listOpenSessions(user.id),
    db().account.findMany({
      where: { userId: user.id, providerId: { in: ["google", "github"] } },
      select: { providerId: true },
    }),
    user.role === "user"
      ? null
      : db().user.findUnique({
          where: { id: user.id },
          select: { twoFactorEnabled: true },
        }),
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

  const options = (["google", "github"] as const).filter(
    (provider) =>
      Boolean(providers[provider]) || accounts.some((account) => account.providerId === provider),
  );
  const linkError =
    params.error === "session"
      ? "Volte a entrar na sua conta antes de associar um método de acesso."
      : params.error === "rate"
        ? "Demasiadas tentativas. Tente outra vez mais tarde."
        : (params.error ?? params.linkError)
          ? "Não foi possível associar o método de acesso. Confirme que usa o mesmo endereço de e-mail verificado."
          : null;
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

      {mfa && (
        <SettingsSection
          title="Autenticação em dois factores"
          lead="Confirme a sessão antes de executar acções sensíveis na administração."
        >
          {mfa.twoFactorEnabled ? <MfaCodeForm /> : <StaffMfaSetup withPassword={withPassword} />}
        </SettingsSection>
      )}

      {options.length > 0 && (
        <SettingsSection title="Métodos de acesso">
          {linkError && (
            <p role="alert" className="text-sm text-destructive">
              {linkError}
            </p>
          )}
          {!linkError && params.linked === "1" && (
            <p role="status" className="text-sm">
              Método de acesso associado.
            </p>
          )}
          <ul className="flex flex-col gap-3">
            {options.map((provider) => {
              const label = provider === "google" ? "Google" : "GitHub";
              const linked = accounts.some((account) => account.providerId === provider);
              return (
                <li key={provider} className="flex items-center justify-between gap-3">
                  <span>{label}</span>
                  {linked ? (
                    <span className="text-sm text-muted-foreground">Associado</span>
                  ) : (
                    <form action={linkSignInProvider}>
                      <input type="hidden" name="provider" value={provider} />
                      <FormButton variant="outline" size="sm">
                        Associar {label}
                      </FormButton>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </SettingsSection>
      )}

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
