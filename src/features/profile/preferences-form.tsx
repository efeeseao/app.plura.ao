"use client";

import { useWatch } from "react-hook-form";

import { FormError, SubmitButton } from "@/features/auth/form-parts";
import { useActionForm } from "@/features/auth/use-action-form";
import { Choice } from "@/features/onboarding/choice";
import { SelectField } from "@/features/onboarding/onboarding-flow";
import {
  objectiveOptions,
  profileOptions,
  residenceOptions,
} from "@/features/onboarding/questions";
import {
  MAX_CHOICES,
  type PreferencesInput,
  preferencesSchema,
} from "@/features/onboarding/schema";
import { updatePreferences } from "@/features/profile/actions";
import { Saved } from "@/features/profile/saved";
import { type CountryOption } from "@/lib/countries";
import { provinces } from "@/lib/provinces";

interface QuestionProps {
  title: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

function Question({ title, hint, error, children }: QuestionProps) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="font-heading text-base font-semibold">{title}</legend>
      {hint && <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>}
      {children}
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
    </fieldset>
  );
}

interface PreferencesFormProps {
  defaults: PreferencesInput;
  countries: CountryOption[];
}

export function PreferencesForm({ defaults, countries }: PreferencesFormProps) {
  const { register, control, errors, pending, formError, done, onSubmit } = useActionForm(
    preferencesSchema,
    updatePreferences,
    defaults,
  );
  const [profiles, objectives, residence] = useWatch({
    control,
    name: ["profiles", "objectives", "residence"],
  });
  const full = (chosen: string[], value: string) =>
    chosen.length >= MAX_CHOICES && !chosen.includes(value);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-7">
      <FormError>{formError}</FormError>
      <Question
        title="Com que perfis se identifica?"
        hint="Até dois. Aparecem no seu perfil público."
        error={errors.profiles?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {profileOptions.map((option) => (
            <Choice
              key={option.value}
              type="checkbox"
              label={option.label}
              value={option.value}
              disabled={full(profiles, option.value)}
              {...register("profiles")}
            />
          ))}
        </div>
      </Question>
      <Question
        title="O que procura na Plura?"
        hint="Até dois. Só a equipa da Plura vê esta resposta."
        error={errors.objectives?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {objectiveOptions.map((option) => (
            <Choice
              key={option.value}
              type="checkbox"
              label={option.label}
              value={option.value}
              disabled={full(objectives, option.value)}
              {...register("objectives")}
            />
          ))}
        </div>
      </Question>
      <Question title="Onde vive?" error={errors.residence?.message}>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {residenceOptions.map((option) => (
            <Choice
              key={option.value}
              type="radio"
              label={option.label}
              value={option.value}
              {...register("residence")}
            />
          ))}
        </div>
        {residence === "angola" && (
          <SelectField
            label="Província"
            placeholder="Escolha a província"
            error={errors.province?.message}
            {...register("province")}
          >
            {provinces.map((province) => (
              <option key={province.key} value={province.key}>
                {province.name}
              </option>
            ))}
          </SelectField>
        )}
        {residence === "diaspora" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="País (opcional)"
              placeholder="Escolha o país"
              error={errors.country?.message}
              {...register("country")}
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Província de origem (opcional)"
              placeholder="Escolha a província"
              error={errors.originProvince?.message}
              {...register("originProvince")}
            >
              {provinces.map((province) => (
                <option key={province.key} value={province.key}>
                  {province.name}
                </option>
              ))}
            </SelectField>
          </div>
        )}
      </Question>
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending} className="sm:w-auto">
          Guardar preferências
        </SubmitButton>
        <Saved when={done && !pending}>Preferências guardadas.</Saved>
      </div>
    </form>
  );
}
