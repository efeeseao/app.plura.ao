import { type Metadata } from "next";

import { BrandPage } from "@/features/brand/brand-page";

export const metadata: Metadata = {
  title: "Manual da marca · Plura",
  description:
    "O símbolo, o logótipo, as cores e a voz da Plura, com os ficheiros para descarregar.",
};

export default function Page() {
  return <BrandPage />;
}
