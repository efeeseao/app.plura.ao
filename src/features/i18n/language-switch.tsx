"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { isPublicPath, localizedHref, splitLocale } from "./locale";
import { useLocale } from "./locale-provider";

export function LanguageSwitch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const locale = useLocale();
  const path = splitLocale(pathname).path;
  if (!isPublicPath(path)) {
    return null;
  }
  const query = params.toString();
  return (
    <nav
      aria-label={locale === "en" ? "Language" : "Idioma"}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border p-0.5 text-xs font-semibold"
    >
      {(["pt", "en"] as const).map((language) => {
        const href = localizedHref(query ? `${path}?${query}` : path, language);
        return (
          <a
            key={language}
            lang={language === "pt" ? "pt-AO" : "en"}
            hrefLang={language === "pt" ? "pt-AO" : "en"}
            aria-label={language === "pt" ? "Português" : "English"}
            aria-current={locale === language ? "page" : undefined}
            href={href}
            className="rounded-md px-1.5 py-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:bg-muted aria-[current]:text-foreground"
            onClick={(event) => {
              if (
                window.location.hash &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault();
                window.location.assign(href + window.location.hash);
              }
            }}
          >
            {language.toUpperCase()}
          </a>
        );
      })}
    </nav>
  );
}
