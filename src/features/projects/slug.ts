/** Addresses under /projectos that belong to the site. */
const reserved = new Set(["meus", "novo", "convites", "publicar", "categorias", "ranking"]);

/**
 * The address of a project, from its name: "Kitanda Fácil 2.0" gives
 * "kitanda-facil-2-0". Falls back to "projecto" when nothing usable is left.
 */
export function slugFromName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
  return slug.length >= 2 && !reserved.has(slug) ? slug : "projecto";
}

/** The candidates to try, in order, until one is free: the slug, then the slug with a number. */
export function slugCandidates(name: string, attempts = 8): string[] {
  const base = slugFromName(name);
  return [base, ...Array.from({ length: attempts - 1 }, (_, index) => `${base}-${index + 2}`)];
}

/** Whether a string from an address can be a slug at all, before asking the database. */
export function looksLikeSlug(value: string): boolean {
  return value.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
