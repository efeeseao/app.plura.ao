import { z } from "zod";

import { optionValues } from "@/features/projects/options";
import { categoryExists, categoryName } from "@/lib/categories";
import { isCountryCode } from "@/lib/countries";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { provinces } from "@/lib/provinces";

export const PAGE_SIZE = LIST_PAGE_SIZE;
const MAX_WORDS = 5;

/** Lower case, without accents, with single spaces: "  Saúde  Pública" gives "saude publica". */
export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const synonyms = [
  ["app", "apps", "aplicacao", "aplicacoes"],
  ["ia", "inteligencia artificial"],
] as const satisfies readonly (readonly string[])[];

function searchTokens(value: string): string {
  return normalizeText(value)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * What a search looks through for one project. The category names are in it,
 * so a search for "pagamentos" finds a project that only picked the category.
 */
export function searchTextOf(project: {
  name: string;
  tagline: string;
  description: string;
  mainCategory: string | null;
  secondaryCategories: string[];
}): string {
  const categories = [project.mainCategory, ...project.secondaryCategories].map((key) =>
    key ? (categoryName(key) ?? "") : "",
  );
  const text = searchTokens(
    [project.name, project.tagline, ...categories, project.description].join(" "),
  ).slice(0, 8000);
  return ` ${text} `;
}

/** The words of a search, each of which a project must contain. A few short words at most. */
export function searchWords(query: string | undefined): string[] {
  return (searchTokens(query ?? "").match(/\binteligencia artificial\b|[^ ]+/g) ?? []).slice(
    0,
    MAX_WORDS,
  );
}

export const sortOptions = [
  { value: "recentes", label: "Mais recentes" },
  { value: "para-si", label: "Para si" },
  { value: "apoiados", label: "Mais apoiados" },
  { value: "antigos", label: "Mais antigos" },
  { value: "nome", label: "Nome (A a Z)" },
] as const;

export const periodOptions = [
  { value: "semana", label: "Esta semana", days: 7 },
  { value: "mes", label: "Este mês", days: 30 },
] as const;

const provinceKeys = provinces.map((province) => province.key as string);

/** One value of a list. Anything else in the address is ignored, never an error. */
const one = (allowed: readonly string[]) =>
  z
    .string()
    .refine((value) => allowed.includes(value))
    .optional()
    .catch(undefined);

/**
 * The filters of the explore page, as they are written in its address. The
 * address comes from anyone, so every value is checked and a bad one counts
 * as not given.
 */
export const exploreParamsSchema = z.object({
  q: z.string().trim().min(1).max(80).optional().catch(undefined),
  categoria: z
    .string()
    .refine((value) => categoryExists(value))
    .optional()
    .catch(undefined),
  fase: one(optionValues.stage),
  disponibilidade: one(optionValues.availability),
  procura: one(optionValues.requests),
  modelo: one(optionValues.monetization),
  ligacao: one(optionValues.angolaTies),
  provincia: one(provinceKeys),
  pais: z
    .string()
    .refine((value): boolean => value === "ao" || isCountryCode(value))
    .optional()
    .catch(undefined),
  periodo: one(periodOptions.map((option) => option.value)),
  ordem: one(sortOptions.map((option) => option.value)),
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
});

export type ExploreParams = z.infer<typeof exploreParamsSchema>;
export type ExploreFilter = Exclude<keyof ExploreParams, "pagina" | "ordem">;

export const filterNames = [
  "q",
  "categoria",
  "fase",
  "disponibilidade",
  "procura",
  "modelo",
  "ligacao",
  "provincia",
  "pais",
  "periodo",
] as const satisfies readonly ExploreFilter[];

/** Reads the filters from an address. Repeated values count once: the first. */
export function parseExploreParams(
  raw: Record<string, string | string[] | undefined>,
): ExploreParams {
  const single = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  return exploreParamsSchema.parse(single);
}

/** The address of the explore page with these filters. Empty ones are left out. */
export function exploreHref(params: ExploreParams, base = "/projectos"): string {
  const { pagina, ...filters } = params;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value);
    }
  }
  if (pagina && pagina > 1) {
    query.set("pagina", String(pagina));
  }
  const text = query.toString();
  return text ? `${base}?${text}` : base;
}

/** The database conditions for a set of filters. Only published projects, always. */
export function exploreWhere(params: ExploreParams, now: Date) {
  const period = periodOptions.find((option) => option.value === params.periodo);
  return {
    status: "published",
    AND: [
      ...searchWords(params.q).map((word) => {
        const alternatives = synonyms.find((group) => group.some((term) => term === word));
        return alternatives
          ? { OR: alternatives.map((term) => ({ searchText: { contains: ` ${term} ` } })) }
          : { searchText: { contains: word } };
      }),
      ...(params.categoria
        ? [
            {
              OR: [
                { mainCategory: params.categoria },
                { secondaryCategories: { has: params.categoria } },
              ],
            },
          ]
        : []),
    ],
    ...(params.fase && { stage: params.fase }),
    ...(params.disponibilidade && { availability: params.disponibilidade }),
    ...(params.modelo && { monetization: params.modelo }),
    ...(params.procura && { requests: { has: params.procura } }),
    ...(params.ligacao && { angolaTies: { has: params.ligacao } }),
    // A province is always in Angola, whatever the address says about the country.
    ...(params.provincia
      ? { baseCountry: "ao", baseProvince: params.provincia }
      : params.pais && { baseCountry: params.pais }),
    ...(period && { publishedAt: { gte: new Date(now.getTime() - period.days * 86_400_000) } }),
  };
}

export function exploreOrder(params: ExploreParams) {
  if (params.ordem === "apoiados") {
    return [{ upvotes: "desc" as const }, { publishedAt: "desc" as const }];
  }
  if (params.ordem === "antigos") {
    return [{ publishedAt: "asc" as const }];
  }
  if (params.ordem === "nome") {
    return [{ name: "asc" as const }, { publishedAt: "desc" as const }];
  }
  return [{ publishedAt: "desc" as const }];
}
