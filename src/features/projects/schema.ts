import { z } from "zod";

import { isPastMonth } from "@/features/announcements/rules";
import { USERNAME_MAX } from "@/features/profile/username";
import { VIDEO_HOSTS } from "@/features/projects/links";
import { needsMainUrl, optionValues } from "@/features/projects/options";
import { categoryExists } from "@/lib/categories";
import { isCountryCode } from "@/lib/countries";
import { provinces } from "@/lib/provinces";
import { parseHttpsUrl } from "@/lib/urls";

export const NAME_MAX = 60;
export const TAGLINE_MAX = 200;
export const DESCRIPTION_MAX = 5000;
export const MAX_SECONDARY_CATEGORIES = 2;
export const MAX_IMAGES = 10;
export const MAX_CREDITS = 10;
export const MAX_DRAFTS = 10;
export const ROLE_MAX = 40;

/*
 * The form holds plain strings ("" for nothing) and lists, and the schema
 * changes nothing but white space. So what the browser checked is exactly
 * what the server checks again, and what is saved.
 */

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use no máximo ${max} caracteres.` });

/** One value of a list, or "" for no answer. */
const choice = (options: readonly string[]) =>
  z.string().refine((value) => value === "" || options.includes(value), {
    error: "Escolha uma opção da lista.",
  });

/** Any number of values of a list, each once. */
const choices = (options: readonly string[]) =>
  z
    .array(z.string())
    .max(options.length)
    .refine((list) => list.every((value) => options.includes(value)), {
      error: "Escolha opções da lista.",
    })
    .refine((list) => new Set(list).size === list.length, { error: "Há opções repetidas." });

const link = (hosts?: readonly string[]) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || parseHttpsUrl(value, hosts) !== null, {
      error: hosts
        ? "Escreva o endereço de um vídeo no YouTube ou no Vimeo."
        : "Escreva um endereço completo, como https://exemplo.com.",
    });

const provinceKeys = provinces.map((province) => province.key as string);

const fields = {
  name: text(NAME_MAX),
  tagline: text(TAGLINE_MAX),
  description: text(DESCRIPTION_MAX),
  mainCategory: z.string().refine((value) => value === "" || categoryExists(value), {
    error: "Escolha uma categoria da lista.",
  }),
  secondaryCategories: z
    .array(z.string())
    .max(MAX_SECONDARY_CATEGORIES, {
      error: `Escolha no máximo ${MAX_SECONDARY_CATEGORIES} categorias secundárias.`,
    })
    .refine((list) => list.every((value) => categoryExists(value)), {
      error: "Escolha categorias da lista.",
    })
    .refine((list) => new Set(list).size === list.length, {
      error: "Há categorias repetidas.",
    }),
  stage: choice(optionValues.stage),
  availability: choice(optionValues.availability),
  mainUrl: link(),
  storeUrl: link(),
  sourceUrl: link(),
  demoUrl: link(),
  docsUrl: link(),
  otherUrl: link(),
  videoUrl: link(VIDEO_HOSTS),
  tagLinks: z.boolean(),
  sourceCode: choice(optionValues.sourceCode),
  monetization: choice(optionValues.monetization),
  customerTypes: choices(optionValues.customerTypes),
  baseCountry: z
    .string()
    // The return type is spelled out so the field stays a plain string for the form.
    .refine((value): boolean => value === "" || value === "ao" || isCountryCode(value), {
      error: "Escolha um país da lista.",
    }),
  baseProvince: z.string().refine((value) => value === "" || provinceKeys.includes(value), {
    error: "Escolha uma província da lista.",
  }),
  baseLocality: text(80),
  // "2023-03": a month, never a day, and not one that has yet to come.
  availableSince: z
    .string()
    .refine((value): boolean => value === "" || isPastMonth(value, new Date()), {
      error: "Indique o ano e o mês, como 2023-03, sem ser no futuro.",
    }),
  angolaTies: choices(optionValues.angolaTies),
  requests: choices(optionValues.requests),
};

/**
 * What a draft may hold: anything, as long as each answer given is valid.
 * Saving a draft never asks for a field to be filled in.
 */
export const draftSchema = z
  .object(fields)
  .refine((value) => !value.secondaryCategories.includes(value.mainCategory), {
    path: ["secondaryCategories"],
    error: "A categoria principal não precisa de ser repetida.",
  });

export type ProjectValues = z.infer<typeof draftSchema>;
export type ProjectField = keyof ProjectValues;

/** What must be there to send a project for review, on top of the draft rules. */
export const publishSchema = draftSchema.superRefine((value, context) => {
  const missing = (path: ProjectField, message: string) => {
    context.addIssue({ code: "custom", path: [path], message });
  };
  if (value.name.length < 2) {
    missing("name", "Dê um nome ao projecto.");
  }
  if (value.tagline.length < 10) {
    missing("tagline", "Descreva o projecto numa frase, com pelo menos 10 caracteres.");
  }
  if (value.mainCategory === "") {
    missing("mainCategory", "Escolha a categoria principal.");
  }
  if (value.stage === "") {
    missing("stage", "Diga em que fase está o projecto.");
  }
  if (value.availability === "") {
    missing("availability", "Diga como se pode experimentar.");
  }
  if (needsMainUrl(value.availability) && value.mainUrl === "") {
    missing("mainUrl", "Indique o link onde se pode experimentar ou pedir acesso.");
  }
});

/** Changing these on a published page needs the team's review, so the owner cannot do it alone. */
export const materialFields = [
  "name",
  "tagline",
  "description",
  "mainCategory",
  "secondaryCategories",
  "mainUrl",
  "storeUrl",
  "sourceUrl",
  "demoUrl",
  "docsUrl",
  "otherUrl",
  "videoUrl",
] as const satisfies readonly ProjectField[];

/** The form's step each field is on, to send the person to the first problem. */
export const fieldStep: Record<ProjectField, number> = {
  name: 0,
  tagline: 0,
  mainCategory: 0,
  secondaryCategories: 0,
  stage: 0,
  availability: 0,
  description: 1,
  videoUrl: 1,
  mainUrl: 2,
  storeUrl: 2,
  sourceUrl: 2,
  demoUrl: 2,
  docsUrl: 2,
  otherUrl: 2,
  tagLinks: 2,
  sourceCode: 2,
  monetization: 2,
  customerTypes: 2,
  baseCountry: 2,
  baseProvince: 2,
  baseLocality: 2,
  availableSince: 2,
  angolaTies: 2,
  requests: 2,
};

export const emptyProject: ProjectValues = {
  name: "",
  tagline: "",
  description: "",
  mainCategory: "",
  secondaryCategories: [],
  stage: "",
  availability: "",
  mainUrl: "",
  storeUrl: "",
  sourceUrl: "",
  demoUrl: "",
  docsUrl: "",
  otherUrl: "",
  videoUrl: "",
  tagLinks: false,
  sourceCode: "",
  monetization: "",
  customerTypes: [],
  baseCountry: "",
  baseProvince: "",
  baseLocality: "",
  availableSince: "",
  angolaTies: [],
  requests: [],
};

export const creditSchema = z.object({
  /** With or without the "@". Empty means the owner credits themselves. */
  username: z
    .string()
    .trim()
    .toLowerCase()
    .transform((value) => value.replace(/^@/, ""))
    .pipe(z.string().max(USERNAME_MAX, { error: "Este nome de utilizador não existe." })),
  role: z
    .string()
    .trim()
    .min(2, { error: "Diga o que a pessoa fez, como Design ou Fundadora." })
    .max(ROLE_MAX, { error: `Use no máximo ${ROLE_MAX} caracteres.` }),
});

export type CreditInput = z.input<typeof creditSchema>;
