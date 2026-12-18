import type { Metadata } from "next";

import { type Locale, localizedHref } from "@/features/i18n/locale";

/** What Plura is, in the words search engines and link previews show. */
export const site = {
  name: "Plura",
  tagline: "Ideias que conectam.",
  title: "Plura · Produtos digitais feitos em Angola e pela diáspora",
  description:
    "A Plura é a plataforma para publicar e descobrir produtos digitais feitos em Angola e pela diáspora angolana: aplicações, sites e serviços, com votos da comunidade, ranking semanal e mapa por província.",
  locale: "pt_AO",
} as const;

/** The public address of the site, without a slash at the end. */
export function siteUrl(): string {
  return (process.env.BETTER_AUTH_URL ?? "http://localhost:3100").replace(/\/+$/, "");
}

/** A path of the site as a full address, for the places that need one. */
export function absolute(path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Cuts a text at a word, for descriptions that would otherwise be cut blindly by whoever shows them. */
export function summarize(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) {
    return clean;
  }
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:]+$/, "")}…`;
}

interface PageMeta {
  /** Without the site's name: it is added here. */
  title: string;
  description: string;
  /** The one address this page answers at, such as "/projectos". */
  path: string;
  /** The picture for link previews. The site's own card when left out. */
  image?: string;
  type?: "website" | "article" | "profile";
  /** The whole title as given, for the home page. */
  absoluteTitle?: boolean;
  locale?: Locale;
}

/**
 * Everything a public page says about itself: title, description, its one
 * address, and the card shown when its link is shared. A page that sets its
 * own Open Graph loses the site's, so all of it is written out here.
 */
export function pageMeta({
  title,
  description,
  path,
  image = "/og",
  type = "website",
  absoluteTitle = false,
  locale,
}: PageMeta): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${site.name}`;
  const text = summarize(description);
  const canonical = locale ? localizedHref(path, locale) : path;
  return {
    title: fullTitle,
    description: text,
    alternates: {
      canonical,
      languages: locale
        ? {
            "pt-AO": localizedHref(path, "pt"),
            en: localizedHref(path, "en"),
            "x-default": localizedHref(path, "pt"),
          }
        : undefined,
    },
    openGraph: {
      type,
      siteName: site.name,
      locale: locale === "en" ? "en_GB" : site.locale,
      url: canonical,
      title,
      description: text,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description: text, images: [image] },
  };
}

/** For pages that exist but are nobody's to find: the account, forms, things not there. */
export const hiddenFromSearch = { robots: { index: false, follow: false } } as const;

/**
 * Structured data as text for a script element. A "<" is written as its
 * escape, so a name with "</script>" in it cannot close the element.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
