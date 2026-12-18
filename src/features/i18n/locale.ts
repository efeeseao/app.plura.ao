export type Locale = "pt" | "en";

export function isLocale(value: string): value is Locale {
  return value === "pt" || value === "en";
}

const publicPaths = new Set([
  "/",
  "/anuncios",
  "/brand",
  "/em-breve",
  "/manutencao",
  "/mapa",
  "/patrocinadores",
  "/privacidade",
  "/projectos",
  "/projectos/categorias",
  "/ranking",
  "/sobre",
  "/termos",
]);

export function isPublicPath(path: string): boolean {
  return (
    publicPaths.has(path) ||
    (path !== "/projectos/meus" && /^\/projectos\/(?:categorias\/)?[^/]+$/.test(path)) ||
    /^\/ranking\/[^/]+$/.test(path) ||
    /^\/@[^/]+$/.test(path)
  );
}

export function splitLocale(path: string): { locale: Locale; path: string; prefixed: boolean } {
  const match = /^\/(en|pt)(?=\/|$)/.exec(path);
  return {
    locale: match?.[1] === "en" ? "en" : "pt",
    path: match ? path.slice(match[0].length) || "/" : path,
    prefixed: Boolean(match),
  };
}

export function localizedHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const pathname = href.split(/[?#]/, 1)[0] ?? "";
  const current = splitLocale(pathname);
  if (!isPublicPath(current.path)) return href;
  const suffix = href.slice(pathname.length);
  return (
    (locale === "en" ? `/en${current.path === "/" ? "" : current.path}` : current.path) + suffix
  );
}

export const formatLocale = (locale: Locale) => (locale === "en" ? "en-GB" : "pt-PT");
