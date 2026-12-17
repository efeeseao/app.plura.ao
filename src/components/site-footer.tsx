import { Suspense } from "react";

import { Link } from "@/components/link";
import { SponsorStrip } from "@/features/promotions/display";

const links = [
  { href: "/projectos", label: "Explorar" },
  { href: "/ranking", label: "Ranking" },
  { href: "/anuncios", label: "Anúncios" },
  { href: "/projectos/categorias", label: "Categorias" },
  { href: "/mapa", label: "Mapa" },
  { href: "/projectos/meus", label: "Publicar" },
  { href: "/patrocinadores", label: "Patrocinadores" },
  { href: "/sobre", label: "Sobre" },
  { href: "/brand", label: "Marca" },
  { href: "/termos", label: "Termos" },
  { href: "/privacidade", label: "Privacidade" },
];

/** The foot of every public page: the ways around the site, and what Plura is. */
export function SiteFooter() {
  return (
    <footer className="mt-10 border-t">
      <Suspense fallback={null}>
        <SponsorStrip />
      </Suspense>
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Plura. Ideias que conectam. Código aberto, sob a licença AGPL-3.0.</p>
        <nav aria-label="Rodapé">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
