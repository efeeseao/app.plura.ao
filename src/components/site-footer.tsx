import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { getTranslations } from "@/features/i18n/server";
import { SponsorStrip } from "@/features/promotions/display";

const groups = [
  {
    title: "Explorar",
    links: [
      { href: "/projectos", label: "Projectos" },
      { href: "/ranking", label: "Ranking" },
      { href: "/anuncios", label: "Anúncios" },
      { href: "/projectos/categorias", label: "Categorias" },
      { href: "/mapa", label: "Mapa" },
    ],
  },
  {
    title: "Plura",
    links: [
      { href: "/projectos/meus", label: "Publicar" },
      { href: "/patrocinadores", label: "Patrocinadores" },
      { href: "/sobre", label: "Sobre" },
      { href: "/brand", label: "Marca" },
    ],
  },
  {
    title: "Informação legal",
    links: [
      { href: "/termos", label: "Termos" },
      { href: "/privacidade", label: "Privacidade" },
    ],
  },
];

const footerLink =
  "rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

export async function SiteFooter() {
  const t = await getTranslations();

  return (
    <footer className="mt-10 border-t bg-card">
      <Suspense fallback={null}>
        <SponsorStrip />
      </Suspense>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 py-10 md:grid-cols-[1fr_2fr]">
          <div>
            <Link href="/" className={footerLink}>
              <Logo className="text-3xl" />
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">{t("Ideias que conectam.")}</p>
          </div>
          <nav aria-label={t("Rodapé")} className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {groups.map((group) => (
              <div key={t(group.title)}>
                <h2 className="mb-3 text-sm font-semibold text-balance">{t(group.title)}</h2>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={footerLink}>
                        {t(link.label)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t py-5 text-sm text-muted-foreground">
          <p>{t("Código aberto, sob a licença AGPL-3.0.")}</p>
          <p>
            {t("Desenvolvido bebendo cerveja por")}{" "}
            <a href="https://linkedin.com/in/efeese" className={`${footerLink} underline`}>
              Fernando dos Santos
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
