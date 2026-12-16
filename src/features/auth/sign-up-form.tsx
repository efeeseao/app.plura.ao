"use client";

import { useActionState } from "react";

import { type FormState, signUp } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/schemas";

const initial: FormState = {};

export function SignUpForm() {
  const [state, action] = useActionState(signUp, initial);

  if (state.done) {
    return (
      <Notice title="Confirme o seu email">
        Enviámos um link para <strong className="text-foreground">{state.values?.email}</strong>.
        Abra-o para activar a conta. Se não o encontrar, veja na pasta de spam.
      </Notice>
    );
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <Field
        label="Nome"
        name="name"
        autoComplete="name"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        required
      />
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
      <Field
        label="Palavra-passe"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`}
        error={state.fieldErrors?.password}
        required
      />
      <FormError>{state.error}</FormError>
      <SubmitButton>Criar conta</SubmitButton>
    </form>
  );
}
