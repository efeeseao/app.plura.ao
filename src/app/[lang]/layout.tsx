import { notFound } from "next/navigation";

import { SiteDocument } from "@/components/site-document";
import { isLocale } from "@/features/i18n/locale";

export { metadata, viewport } from "@/components/site-document";

export function generateStaticParams() {
  return [{ lang: "pt" }, { lang: "en" }];
}

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  return <SiteDocument locale={lang}>{children}</SiteDocument>;
}
