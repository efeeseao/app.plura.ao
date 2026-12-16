"use client";

import Link from "next/link";
import { useActionState } from "react";

import { type FormState, signIn } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";

const initial: FormState = {};

export function SignInForm() {
  const [state, action] = useActionState(signIn, initial);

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
      <Field
        label="Palavra-passe"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
        aside={
          <Link
            href="/recuperar-palavra-passe"
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Esqueceu-se?
          </Link>
        }
      />
      <FormError>{state.error}</FormError>
      <SubmitButton>Entrar</SubmitButton>
    </form>
  );
}
