import { ogCard } from "@/lib/og";

/** The card for links to pages that have none of their own. */
export function GET() {
  return ogCard({
    eyebrow: "Ideias que conectam",
    title: "Publique e descubra o que se faz em Angola",
    text: "Aplicações, sites e serviços, com votos da comunidade, ranking semanal e mapa por província.",
  });
}
