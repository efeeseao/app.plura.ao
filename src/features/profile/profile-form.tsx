"use client";

import { useId } from "react";
import { useWatch } from "react-hook-form";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Field, SubmitButton } from "@/features/auth/form-parts";
import { useActionForm } from "@/features/auth/use-action-form";
import { updateProfile } from "@/features/profile/actions";
import { BIO_MAX, HEADLINE_MAX, type ProfileInput, profileSchema } from "@/features/profile/schema";

interface ProfileFormProps {
  defaults: ProfileInput;
  /** Set when the username changed recently: the day it can change again, already written out. */
  usernameLockedUntil?: string;
}

export function ProfileForm({ defaults, usernameLockedUntil }: ProfileFormProps) {
  const { register, control, errors, pending, onSubmit } = useActionForm(
    profileSchema,
    updateProfile,
    defaults,
    {
      saved: "Perfil guardado.",
    },
  );
  const bioId = useId();
  const bio = useWatch({ control, name: "bio" });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Field
        label="Nome"
        autoComplete="name"
        placeholder="Ana Paula dos Santos"
        error={errors.name?.message}
        {...register("name")}
      />
      <Field
        label="Nome de utilizador"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="anapaula"
        readOnly={Boolean(usernameLockedUntil)}
        hint={
          usernameLockedUntil
            ? `Mudou-o há pouco. Pode voltar a mudar a ${usernameLockedUntil}.`
            : "É o endereço do seu perfil: plura.ao/@nome. Só pode mudá-lo de 30 em 30 dias."
        }
        error={errors.username?.message}
        {...register("username")}
      />
      <Field
        label="Apresentação"
        maxLength={HEADLINE_MAX}
        placeholder="Designer de produto em Luanda"
        hint="Uma linha sobre o que faz."
        error={errors.headline?.message}
        {...register("headline")}
      />
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor={bioId}>Sobre si</Label>
          <span className="text-sm text-muted-foreground tabular-nums">
            {bio?.length ?? 0}/{BIO_MAX}
          </span>
        </div>
        <Textarea
          id={bioId}
          rows={5}
          maxLength={BIO_MAX}
          placeholder="O que constrói, o que já fez, o que procura."
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={errors.bio ? `${bioId}-error` : undefined}
          {...register("bio")}
        />
        {errors.bio && (
          <p id={`${bioId}-error`} className="text-sm font-medium text-destructive">
            {errors.bio.message}
          </p>
        )}
      </div>
      <Field
        label="Site"
        type="url"
        inputMode="url"
        placeholder="https://exemplo.com"
        error={errors.websiteUrl?.message}
        {...register("websiteUrl")}
      />
      <Field
        label="GitHub"
        type="url"
        inputMode="url"
        placeholder="https://github.com/nome"
        error={errors.githubUrl?.message}
        {...register("githubUrl")}
      />
      <Field
        label="LinkedIn"
        type="url"
        inputMode="url"
        placeholder="https://linkedin.com/in/nome"
        error={errors.linkedinUrl?.message}
        {...register("linkedinUrl")}
      />
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-4.5 accent-primary"
          {...register("showLocation")}
        />
        <span>
          <span className="font-medium">Mostrar onde vivo no perfil público</span>
          <span className="block text-muted-foreground">
            Só a província ou o país. Pode mudá-los nas preferências.
          </span>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending} className="sm:w-auto">
          Guardar perfil
        </SubmitButton>
        <Button asChild variant="outline">
          <Link href={`/@${defaults.username}`}>Ver o meu perfil público</Link>
        </Button>
      </div>
    </form>
  );
}
