import { BrandPage } from "@/features/brand/brand-page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Manual da marca",
  description:
    "O símbolo, o logótipo, as cores e a voz da Plura, com os ficheiros para descarregar.",
  path: "/brand",
});

export default function Page() {
  return <BrandPage />;
}
