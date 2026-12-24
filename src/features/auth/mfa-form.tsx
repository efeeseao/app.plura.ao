"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { FormButton } from "@/components/form-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/features/auth/form-parts";
import {
  completeMfaSignIn,
  startStaffMfa,
  verifyStaffMfa,
} from "@/features/auth/staff-mfa-actions";

export function MfaCodeForm({ signingIn = false, enrolling = false }) {
  const router = useRouter();
  const [recovery, setRecovery] = useState(false);
  const [state, action] = useActionState(signingIn ? completeMfaSignIn : verifyStaffMfa, {});

  if (enrolling && state.done) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="status" className="text-sm">
          A autenticação em dois factores está activa. Guarde os códigos de recuperação.
        </p>
        <button
          type="button"
          className="text-sm font-medium underline underline-offset-4"
          onClick={() => {
            router.refresh();
          }}
        >
          Continuar para a confirmação da sessão
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="method" value={recovery ? "recovery" : "totp"} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="mfa-code">
          {recovery ? "Código de recuperação" : "Código da aplicação"}
        </Label>
        <Input
          key={recovery ? "recovery" : "totp"}
          id="mfa-code"
          name="code"
          autoComplete="one-time-code"
          inputMode={recovery ? "text" : "numeric"}
          maxLength={recovery ? 32 : 6}
          required
        />
      </div>
      {state.error && <FormError>{state.error}</FormError>}
      {state.done && (
        <p role="status" className="text-sm">
          Segundo factor confirmado para esta sessão.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <FormButton size="sm">Confirmar código</FormButton>
        {signingIn && (
          <button
            type="button"
            className="text-sm underline underline-offset-4"
            onClick={() => {
              setRecovery(!recovery);
            }}
          >
            {recovery ? "Usar a aplicação autenticadora" : "Usar um código de recuperação"}
          </button>
        )}
      </div>
    </form>
  );
}

export function StaffMfaSetup({ withPassword }: { withPassword: boolean }) {
  const [state, action] = useActionState(startStaffMfa, {});

  if (state.secret && state.backupCodes) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm">Adicione esta chave manualmente à sua aplicação autenticadora.</p>
        <code className="rounded-md bg-muted p-2 text-sm break-all">{state.secret}</code>
        <p className="text-sm">Guarde estes códigos de recuperação num lugar seguro.</p>
        <ul className="grid grid-cols-2 gap-2 rounded-md bg-muted p-2 font-mono text-sm">
          {state.backupCodes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <MfaCodeForm enrolling />
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col items-start gap-3">
      {withPassword && (
        <div className="flex w-full flex-col gap-1.5">
          <Label htmlFor="mfa-password">Palavra-passe actual</Label>
          <Input
            id="mfa-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
      )}
      {state.error && <FormError>{state.error}</FormError>}
      <FormButton variant="outline" size="sm">
        Configurar aplicação autenticadora
      </FormButton>
    </form>
  );
}
