"use client";

import { english } from "./english";
import { useLocale } from "./locale-provider";
import { translator } from "./translate";

export function useTranslations() {
  return translator(useLocale(), english);
}
