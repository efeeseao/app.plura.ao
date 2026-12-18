import { english } from "./english";
import type { Locale } from "./locale";

export interface Translate {
  (message: string): string;
  (parts: TemplateStringsArray, ...values: (string | number)[]): string;
}

export function translator(
  locale: Locale,
  dictionary: Readonly<Record<string, string>>,
): Translate {
  return (input: string | TemplateStringsArray, ...values: (string | number)[]) => {
    const source =
      typeof input === "string"
        ? input
        : input.reduce(
            (text, part, index) => text + (index === 0 ? "" : `{{${index - 1}}}`) + part,
            "",
          );
    const key = source.trim().replace(/\s+/g, " ");
    const translated =
      locale === "en" && Object.hasOwn(dictionary, key) ? dictionary[key] : undefined;
    const text =
      translated === undefined ? source : source.replace(/\S(?:[\s\S]*\S)?/, () => translated);
    return values.length
      ? text.replace(/\{\{(\d+)\}\}/g, (match: string, index: string) =>
          String(values[Number(index)] ?? match),
        )
      : text;
  };
}

export function translations(locale: Locale) {
  return translator(locale, english);
}
