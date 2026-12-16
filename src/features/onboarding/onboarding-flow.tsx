"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown01Icon, ArrowLeft02Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { completeOnboarding } from "@/features/onboarding/actions";
import { Choice } from "@/features/onboarding/choice";
import { type OnboardingResult, OnboardingSuccess } from "@/features/onboarding/onboarding-success";
import {
  foundUsByOptions,
  objectiveOptions,
  profileOptions,
  residenceOptions,
  stepTitles,
} from "@/features/onboarding/questions";
import {
  MAX_CHOICES,
  type OnboardingAnswers,
  type OnboardingInput,
  onboardingSchema,
  stepSchemas,
} from "@/features/onboarding/schema";
import { type CountryOption } from "@/lib/countries";
import { provinces } from "@/lib/provinces";
import { cn } from "@/lib/utils";

const LAST_STEP = stepTitles.length - 1;

/** A group of answers with its question as the legend and its error announced. */
function Question({
  hint,
  error,
  children,
}: {
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <div className="flex flex-col gap-2">{children}</div>
      <p role="alert" className="min-h-5 text-sm font-medium text-destructive">
        {error}
      </p>
    </div>
  );
}

interface SelectFieldProps extends ComponentProps<"select"> {
  label: string;
  placeholder: string;
  error?: string;
  children: ReactNode;
}

export function SelectField({ label, placeholder, error, children, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {/* The browser's own arrow sits against the edge: ours has the same room as the text. */}
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 w-full appearance-none truncate rounded-lg border border-input bg-background pr-10 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
          {...props}
        >
          <option value="">{placeholder}</option>
          {children}
        </select>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-muted-foreground"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface OnboardingFlowProps {
  user: { name: string; image: string | null };
  /** Built on the server, where the country names come from. */
  countries: CountryOption[];
}

/**
 * The four onboarding questions, one per step, then the welcome screen.
 * Nothing is saved until the last step: going back never loses an answer.
 */
export function OnboardingFlow({ user, countries }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<OnboardingResult | null>(null);
  const [serverError, setServerError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  const form = useForm<OnboardingInput, unknown, OnboardingAnswers>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      profiles: [],
      objectives: [],
      province: "",
      country: "",
      originProvince: "",
    },
  });
  const { register, control, getValues, setError, clearErrors, handleSubmit, formState } = form;
  const { errors, isSubmitting } = formState;
  const [profiles, objectives, residence] = useWatch({
    control,
    name: ["profiles", "objectives", "residence"],
  });

  // Each step is a new question: move focus to it so it is read out.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    heading.current?.focus();
  }, [step]);

  if (result) {
    return (
      <OnboardingSuccess
        user={user}
        result={result}
        ready
        exploreHref="/projectos"
        publishHref="/projectos/meus"
      />
    );
  }

  /** Checks the current step alone and opens the next one only when it is right. */
  const next = () => {
    const checked = stepSchemas[step]?.safeParse(getValues());
    if (!checked || checked.success) {
      clearErrors();
      setStep((value) => Math.min(value + 1, LAST_STEP));
      return;
    }
    clearErrors();
    for (const issue of checked.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string") {
        setError(field as keyof OnboardingInput, { message: issue.message });
      }
    }
  };

  const submit = handleSubmit(async (answers) => {
    setServerError(undefined);
    const response = await completeOnboarding(answers);
    if (response.ok) {
      setResult(response.result);
    } else {
      setServerError(response.error);
    }
  });

  /** An error goes away as soon as the person answers the field it was about. */
  const answering = (field: keyof OnboardingInput) => ({
    onChange: () => {
      clearErrors(field);
      setServerError(undefined);
    },
  });

  /** Once two are picked, the rest wait until one is given up. */
  const full = (picked: string[], value: string) =>
    picked.length >= MAX_CHOICES && !picked.includes(value);

  const twoHint = "Escolha uma ou duas opções.";

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (step === LAST_STEP) {
          void submit();
        } else {
          next();
        }
      }}
      className="rounded-2xl border bg-card px-5 py-7 shadow-sm sm:px-8 sm:py-9"
    >
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          Passo {step + 1} de {stepTitles.length}
        </p>
        <div
          role="progressbar"
          aria-label="Progresso"
          aria-valuemin={1}
          aria-valuemax={stepTitles.length}
          aria-valuenow={step + 1}
          className="flex gap-1.5"
        >
          {stepTitles.map((title, index) => (
            <span
              key={title}
              className={cn(
                "h-1.5 w-8 rounded-full transition-colors",
                index <= step ? "bg-primary" : "bg-border",
              )}
            />
          ))}
        </div>
      </div>

      <fieldset className="mt-6 min-w-0">
        <legend className="contents">
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-heading text-2xl font-extrabold tracking-tight text-balance outline-none"
          >
            {stepTitles[step]}
          </h1>
        </legend>

        <div className="mt-4">
          {step === 0 && (
            <Question hint={twoHint} error={errors.profiles?.message}>
              {profileOptions.map((option) => (
                <Choice
                  key={option.value}
                  type="checkbox"
                  label={option.label}
                  value={option.value}
                  disabled={full(profiles, option.value)}
                  {...register("profiles", answering("profiles"))}
                />
              ))}
            </Question>
          )}

          {step === 1 && (
            <Question hint={twoHint} error={errors.objectives?.message}>
              {objectiveOptions.map((option) => (
                <Choice
                  key={option.value}
                  type="checkbox"
                  label={option.label}
                  value={option.value}
                  disabled={full(objectives, option.value)}
                  {...register("objectives", answering("objectives"))}
                />
              ))}
            </Question>
          )}

          {step === 2 && (
            <Question error={errors.residence?.message}>
              {residenceOptions.map((option) => (
                <Choice
                  key={option.value}
                  type="radio"
                  label={option.label}
                  value={option.value}
                  {...register("residence", answering("residence"))}
                />
              ))}
              {residence === "angola" && (
                <div className="mt-3">
                  <SelectField
                    label="Província"
                    placeholder="Escolha a província"
                    error={errors.province?.message}
                    autoComplete="address-level1"
                    {...register("province", answering("province"))}
                  >
                    {provinces.map((province) => (
                      <option key={province.key} value={province.key}>
                        {province.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
              )}
              {residence === "diaspora" && (
                <div className="mt-3 flex flex-col gap-4">
                  <SelectField
                    label="País onde vive (opcional)"
                    placeholder="Escolha o país"
                    error={errors.country?.message}
                    autoComplete="country"
                    {...register("country", answering("country"))}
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
                    {...register("originProvince", answering("originProvince"))}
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
          )}

          {step === 3 && (
            <Question error={errors.foundUsBy?.message ?? serverError}>
              {foundUsByOptions.map((option) => (
                <Choice
                  key={option.value}
                  type="radio"
                  label={option.label}
                  value={option.value}
                  {...register("foundUsBy", answering("foundUsBy"))}
                />
              ))}
            </Question>
          )}
        </div>
      </fieldset>

      <div className="mt-4 flex items-center justify-between gap-3">
        {step > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="h-11"
            onClick={() => {
              setStep((value) => value - 1);
            }}
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} />
            Voltar
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" size="lg" className="h-11 min-w-32" aria-disabled={isSubmitting}>
          {isSubmitting && <HugeiconsIcon icon={Loading03Icon} className="animate-spin" />}
          {step === LAST_STEP ? "Concluir" : "Continuar"}
        </Button>
      </div>
    </form>
  );
}
