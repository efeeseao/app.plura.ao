"use client";

import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/schemas";
import { useActionForm } from "@/features/auth/use-action-form";
import { changePassword } from "@/features/profile/actions";
import { Saved } from "@/features/profile/saved";
import { changePasswordSchema } from "@/features/profile/schema";

export function ChangePasswordForm() {
  const { register, errors, pending, formError, done, onSubmit } = useActionForm(
    changePasswordSchema,
    changePassword,
    { currentPassword: "", newPassword: "" },
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError>{formError}</FormError>
      <Field
        label="Palavra-passe actual"
        type="password"
        autoComplete="current-password"
        placeholder="A que usa hoje"
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <Field
        label="Nova palavra-passe"
        type="password"
        autoComplete="new-password"
        placeholder="Pelo menos 10 caracteres"
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres. As sessões noutros dispositivos terminam.`}
        error={errors.newPassword?.message}
        {...register("newPassword")}
      />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending} className="sm:w-auto">
          Mudar palavra-passe
        </SubmitButton>
        <Saved when={done && !pending}>Palavra-passe alterada.</Saved>
      </div>
    </form>
  );
}
