import { z } from "zod";

import { isCountryCode } from "@/lib/countries";
import { provinces } from "@/lib/provinces";

/** How many profiles and objectives someone can pick: few enough to say what matters most. */
export const MAX_CHOICES = 2;

export const profileValues = [
  "student",
  "technology-professional",
  "founder",
  "investor",
  "company",
  "institution",
] as const;
export type Profile = (typeof profileValues)[number];

export const objectiveValues = [
  "discover-products",
  "launch-product",
  "networking",
  "explore",
] as const;
export type Objective = (typeof objectiveValues)[number];

export const residenceValues = ["angola", "diaspora"] as const;
export type Residence = (typeof residenceValues)[number];

export const foundUsByValues = ["social-media", "friends", "event", "online-search"] as const;
export type FoundUsBy = (typeof foundUsByValues)[number];

const provinceKeys = provinces.map((province) => province.key);

/** One or two distinct answers. */
const choices = <const T extends readonly [string, ...string[]]>(values: T, empty: string) =>
  z
    .array(z.enum(values))
    .min(1, { error: empty })
    .max(MAX_CHOICES, { error: "Escolha no máximo duas opções." })
    .refine((picked) => new Set(picked).size === picked.length, {
      error: "Cada opção só pode ser escolhida uma vez.",
    });

/**
 * A select left on its empty first option sends "". Missing is accepted too:
 * the server checks answers the browser has already cleaned.
 */
const optionalSelect = z
  .string()
  .optional()
  .transform((value) => (value === "" ? undefined : value));

const profiles = choices(profileValues, "Escolha pelo menos um perfil.");
const objectives = choices(objectiveValues, "Escolha pelo menos um objectivo.");
const foundUsBy = z.enum(foundUsByValues, { error: "Escolha uma opção." });

const place = {
  residence: z.enum(residenceValues, { error: "Diga onde vive." }),
  province: optionalSelect,
  country: optionalSelect,
  originProvince: optionalSelect,
};

interface Place {
  residence: Residence;
  province?: string;
  country?: string;
  originProvince?: string;
}

/** The rules that tie the place fields together: a province in Angola, known values abroad. */
function checkPlace(value: Place, context: z.RefinementCtx) {
  const isProvince = (key: string | undefined) =>
    key !== undefined && provinceKeys.some((known) => known === key);

  if (value.residence === "angola" && !isProvince(value.province)) {
    context.addIssue({ code: "custom", path: ["province"], message: "Escolha a província." });
  }
  if (value.residence === "diaspora") {
    if (value.country !== undefined && !isCountryCode(value.country)) {
      context.addIssue({ code: "custom", path: ["country"], message: "Escolha um país da lista." });
    }
    if (value.originProvince !== undefined && !isProvince(value.originProvince)) {
      context.addIssue({
        code: "custom",
        path: ["originProvince"],
        message: "Escolha uma província da lista.",
      });
    }
  }
}

export const onboardingSchema = z
  .object({ profiles, objectives, ...place, foundUsBy })
  .superRefine(checkPlace)
  // Keep only the place fields that belong to the chosen residence.
  .transform((value) =>
    value.residence === "angola"
      ? { ...value, country: undefined, originProvince: undefined }
      : { ...value, province: undefined },
  );

/**
 * The answers that stay editable in the settings: who the person is, what
 * they look for and where they live. "How did you find us" is asked once.
 */
export const preferencesSchema = z
  .object({ profiles, objectives, ...place })
  .superRefine(checkPlace)
  .transform((value) =>
    value.residence === "angola"
      ? { ...value, country: undefined, originProvince: undefined }
      : { ...value, province: undefined },
  );

export type PreferencesInput = z.input<typeof preferencesSchema>;

/**
 * One schema per step, in order. A step is checked on its own before the
 * next one opens: the rules across fields above only run once every field
 * is valid, which is too late to stop someone on the step they belong to.
 */
export const stepSchemas = [
  z.object({ profiles }),
  z.object({ objectives }),
  z.object(place).superRefine(checkPlace),
  z.object({ foundUsBy }),
] as const;

/** What the form holds while it is being filled in. */
export type OnboardingInput = z.input<typeof onboardingSchema>;
/** What is saved. */
export type OnboardingAnswers = z.output<typeof onboardingSchema>;
