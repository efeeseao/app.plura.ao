"use client";

import Link from "next/link";

import { signIn } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { signInSchema } from "@/features/auth/schemas";
import { useActionForm } from "@/features/auth/use-action-form";

export function SignInForm() {
  const { register, errors, pending, formError, onSubmit } = useActionForm(signInSchema, signIn, {
    email: "",
    password: "",
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="nome@exemplo.com"
        error={errors.email?.message}
        {...register("email")}
      />
      <Field
        label="Palavra-passe"
        type="password"
        autoComplete="current-password"
        placeholder="A sua palavra-passe"
        error={errors.password?.message}
        aside={
          <Link
            href="/recuperar-palavra-passe"
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Esqueceu-se?
          </Link>
        }
        {...register("password")}
      />
      <FormError>{formError}</FormError>
      <SubmitButton pending={pending}>Entrar</SubmitButton>
    </form>
  );
}
