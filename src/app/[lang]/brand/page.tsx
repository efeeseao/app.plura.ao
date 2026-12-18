import type { Metadata } from "next";

import { BrandPage } from "@/features/brand/brand-page";
import { publicLocale, translations } from "@/features/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Manual da marca"),
    description: t(
      "O símbolo, o logótipo, as cores e a voz da Plura, com os ficheiros para descarregar.",
    ),
    path: "/brand",
  });
}

export default function Page() {
  return <BrandPage />;
}
