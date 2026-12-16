"use client";

import Link from "next/link";
import { useActionState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { type FormState, resetPassword } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";

const initial: FormState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, initial);

  if (state.done) {
    return (
      <Notice title="Palavra-passe alterada">
        <span className="block">Já pode entrar com a nova palavra-passe.</span>
        <Link href="/entrar" className={cn(buttonVariants({ size: "lg" }), "mt-4 h-11 w-full")}>
          Entrar
        </Link>
      </Notice>
    );
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Field
        label="Nova palavra-passe"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`}
        error={state.fieldErrors?.password}
        required
      />
      <FormError>{state.error}</FormError>
      <SubmitButton>Guardar palavra-passe</SubmitButton>
    </form>
  );
}
