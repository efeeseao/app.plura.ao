import { lang } from "next/root-params";

import { editorialEnglish } from "./editorial-english";
import { english } from "./english";
import type { Locale } from "./locale";
import { translator } from "./translate";

const messages = { ...english, ...editorialEnglish };

export function translations(locale: Locale) {
  return translator(locale, messages);
}

export async function publicLocale(): Promise<Locale> {
  return (await lang()) === "en" ? "en" : "pt";
}

export async function getTranslations() {
  return translations(await publicLocale());
}
