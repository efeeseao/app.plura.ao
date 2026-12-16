"use client";

import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { useActionForm } from "@/features/auth/use-action-form";
import { deleteAccount } from "@/features/profile/actions";
import { deleteAccountSchema } from "@/features/profile/schema";

interface DeleteAccountFormProps {
  username: string;
  /** Accounts with a password must give it. */
  askPassword: boolean;
}

export function DeleteAccountForm({ username, askPassword }: DeleteAccountFormProps) {
  const { register, errors, pending, formError, onSubmit } = useActionForm(
    deleteAccountSchema,
    deleteAccount,
    { confirmation: "", password: "" },
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError>{formError}</FormError>
      <Field
        label={`Para confirmar, escreva ${username}`}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={username}
        error={errors.confirmation?.message}
        {...register("confirmation")}
      />
      {askPassword && (
        <Field
          label="Palavra-passe"
          type="password"
          autoComplete="current-password"
          placeholder="A sua palavra-passe"
          error={errors.password?.message}
          {...register("password")}
        />
      )}
      <SubmitButton pending={pending} variant="destructive" className="sm:w-auto sm:self-start">
        Apagar a minha conta para sempre
      </SubmitButton>
    </form>
  );
}
