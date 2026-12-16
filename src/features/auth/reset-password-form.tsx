"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { resetPassword } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";
import { MIN_PASSWORD_LENGTH, resetPasswordSchema } from "@/features/auth/schemas";
import { useActionForm } from "@/features/auth/use-action-form";
import { cn } from "@/lib/utils";

export function ResetPasswordForm({ token }: { token: string }) {
  const { register, errors, pending, formError, done, onSubmit } = useActionForm(
    resetPasswordSchema,
    resetPassword,
    { token, password: "" },
  );

  if (done) {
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
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <input type="hidden" {...register("token")} />
      <Field
        label="Nova palavra-passe"
        type="password"
        autoComplete="new-password"
        placeholder="Crie uma palavra-passe"
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`}
        error={errors.password?.message}
        {...register("password")}
      />
      <FormError>{formError}</FormError>
      <SubmitButton pending={pending}>Guardar palavra-passe</SubmitButton>
    </form>
  );
}
