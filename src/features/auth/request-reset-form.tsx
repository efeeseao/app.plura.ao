"use client";

import { requestPasswordReset } from "@/features/auth/actions";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";
import { requestResetSchema } from "@/features/auth/schemas";
import { useActionForm } from "@/features/auth/use-action-form";

export function RequestResetForm() {
  const { register, getValues, errors, pending, formError, done, onSubmit } = useActionForm(
    requestResetSchema,
    requestPasswordReset,
    { email: "" },
  );

  if (done) {
    return (
      <Notice title="Veja o seu email">
        Se existir uma conta com{" "}
        <strong className="text-foreground">{getValues("email").trim().toLowerCase()}</strong>,
        enviámos um link para escolher uma nova palavra-passe. É válido durante 1 hora.
      </Notice>
    );
  }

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
      <FormError>{formError}</FormError>
      <SubmitButton pending={pending}>Enviar link</SubmitButton>
    </form>
  );
}
