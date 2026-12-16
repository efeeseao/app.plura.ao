"use client";

import { useActionState } from "react";

import { type FormState, requestPasswordReset } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";

const initial: FormState = {};

export function RequestResetForm() {
  const [state, action] = useActionState(requestPasswordReset, initial);

  if (state.done) {
    return (
      <Notice title="Veja o seu email">
        Se existir uma conta com <strong className="text-foreground">{state.values?.email}</strong>,
        enviámos um link para escolher uma nova palavra-passe. É válido durante 1 hora.
      </Notice>
    );
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <FormError>{state.error}</FormError>
      <SubmitButton>Enviar link</SubmitButton>
    </form>
  );
}
