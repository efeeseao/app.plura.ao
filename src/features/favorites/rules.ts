import { z } from "zod";

import { categoryName } from "@/lib/categories";

export const favoriteSchema = z.object({
  projectId: z.string().min(1).max(64),
  saved: z.boolean(),
});

export const PENDING_FAVORITE_COOKIE = "plura-favorito-pendente";
/** Long enough to sign in, short enough that a forgotten click saves nothing days later. */
export const PENDING_FAVORITE_SECONDS = 15 * 60;

/** Reads back the project waiting to be saved. The cookie comes from the browser: checked like any input. */
export function parsePendingFavorite(raw: string | undefined): string | null {
  return raw && /^[A-Za-z0-9_-]{1,64}$/.test(raw) ? raw : null;
}

export const favoriteSorts = [
  { value: "recentes", label: "Guardados há menos tempo" },
  { value: "nome", label: "Nome" },
] as const;

export type FavoriteSort = (typeof favoriteSorts)[number]["value"];

export interface FavoriteParams {
  sort: FavoriteSort;
  category?: string;
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the list's address. Anything unknown falls back to the default. */
export function parseFavoriteParams(
  search: Record<string, string | string[] | undefined>,
): FavoriteParams {
  const category = first(search.categoria);
  return {
    sort: first(search.ordem) === "nome" ? "nome" : "recentes",
    category: category && categoryName(category) ? category : undefined,
  };
}

/** The address of the list with these choices; the defaults are left out. */
export function favoritesHref(params: Partial<FavoriteParams>): string {
  const search = new URLSearchParams();
  if (params.sort === "nome") {
    search.set("ordem", "nome");
  }
  if (params.category) {
    search.set("categoria", params.category);
  }
  const query = search.toString();
  return query ? `/favoritos?${query}` : "/favoritos";
}

/** The categories of a list with how many projects each has, most first. */
export function categoryCounts(
  projects: { mainCategory: string | null }[],
): { key: string; name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const project of projects) {
    if (project.mainCategory) {
      counts.set(project.mainCategory, (counts.get(project.mainCategory) ?? 0) + 1);
    }
  }
  return [...counts]
    .flatMap(([key, count]) => {
      const name = categoryName(key);
      return name ? [{ key, name, count }] : [];
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt"));
}

/** Orders and narrows a list of saved projects. */
export function arrange<T extends { name: string; mainCategory: string | null; savedAt: Date }>(
  projects: T[],
  params: FavoriteParams,
): T[] {
  const shown = params.category
    ? projects.filter((project) => project.mainCategory === params.category)
    : [...projects];
  return shown.sort((a, b) =>
    params.sort === "nome"
      ? a.name.localeCompare(b.name, "pt", { sensitivity: "base" })
      : b.savedAt.getTime() - a.savedAt.getTime(),
  );
}
