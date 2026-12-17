"use client";

import { Link } from "@/components/link";
import { signUp } from "@/features/auth/actions";
import { Field, SubmitButton } from "@/features/auth/form-parts";
import { Notice } from "@/features/auth/notice";
import { MIN_PASSWORD_LENGTH, signUpSchema } from "@/features/auth/schemas";
import { useActionForm } from "@/features/auth/use-action-form";

const legalLink = "font-medium text-foreground underline underline-offset-4";

export function SignUpForm() {
  const { register, getValues, errors, pending, done, onSubmit } = useActionForm(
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
      <p data-legal className="text-sm text-muted-foreground">
        Ao criar conta, aceita os{" "}
        <Link href="/termos" target="_blank" className={legalLink}>
          termos de utilização
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" target="_blank" className={legalLink}>
          política de privacidade
        </Link>
        .
      </p>
      <SubmitButton pending={pending}>Criar conta</SubmitButton>
    </form>
  );
}
