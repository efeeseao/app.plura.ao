"use client";

import { signUp } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";
import { MIN_PASSWORD_LENGTH, signUpSchema } from "@/features/auth/schemas";
import { useActionForm } from "@/features/auth/use-action-form";

export function SignUpForm() {
  const { register, getValues, errors, pending, formError, done, onSubmit } = useActionForm(
    signUpSchema,
    signUp,
    { name: "", email: "", password: "" },
  );

  if (done) {
    return (
      <Notice title="Confirme o seu email">
        Enviámos um link para{" "}
        <strong className="text-foreground">{getValues("email").trim().toLowerCase()}</strong>.
        Abra-o para activar a conta. Se não o encontrar, veja na pasta de spam.
      </Notice>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field
        label="Nome"
        autoComplete="name"
        placeholder="O seu nome completo"
        error={errors.name?.message}
        {...register("name")}
      />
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
        autoComplete="new-password"
        placeholder="Crie uma palavra-passe"
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`}
        error={errors.password?.message}
        {...register("password")}
      />
      <FormError>{formError}</FormError>
      <SubmitButton pending={pending}>Criar conta</SubmitButton>
    </form>
  );
}
