import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { SponsorMark } from "@/features/promotions/display";
import { allSponsors } from "@/features/promotions/queries";
import { categoryName } from "@/lib/categories";
import { pageNumber } from "@/lib/pagination";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Patrocinadores"),
    description: t("Quem apoia a Plura, e as regras do conteúdo pago na plataforma."),
    path: "/patrocinadores",
  });
}

async function Sponsors({
  searchParams,
}: Pick<PageProps<"/[lang]/patrocinadores">, "searchParams">) {
  const t = await getTranslations();

  const params = await searchParams;
  const { platform, categories } = await allSponsors(
    pageNumber(params),
    pageNumber(params, "pagina-categorias"),
  );
  if (platform.total === 0 && categories.total === 0) {
    return (
      <p className="rounded-2xl border border-dashed px-5 py-10 text-center text-muted-foreground">
        {t("A Plura ainda não tem patrocinadores.")}
      </p>
    );
  }
  return (
    <>
      {platform.total > 0 && (
        <section id="plataforma" className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            {t("Apoiam a plataforma")}
          </h2>
          <ul className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-6" data-sponsors="page">
            {platform.items.map((sponsor) => (
              <li key={sponsor.id}>
                <SponsorMark sponsor={sponsor} large />
              </li>
            ))}
          </ul>
          <ListPagination
            path="/patrocinadores"
            params={params}
            pagination={platform}
            label={t("Páginas de patrocinadores da plataforma")}
            anchor="plataforma"
          />
        </section>
      )}
      {categories.total > 0 && (
        <section id="categorias" className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            {t("Apoiam uma categoria")}
          </h2>
          <ul className="mt-4 flex flex-col divide-y">
            {categories.items.map((sponsor) => (
              <li key={sponsor.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <SponsorMark sponsor={sponsor} />
                <Link
                  href={`/projectos/categorias/${sponsor.category ?? ""}`}
                  className="text-sm text-muted-foreground underline underline-offset-4"
                >
                  {t(categoryName(sponsor.category ?? "") ?? sponsor.category ?? "")}
                </Link>
              </li>
            ))}
          </ul>
          <ListPagination
            path="/patrocinadores"
            params={params}
            pagination={categories}
            pageKey="pagina-categorias"
            label={t("Páginas de patrocinadores das categorias")}
            anchor="categorias"
          />
        </section>
      )}
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[lang]/patrocinadores">) {
  const t = await getTranslations();

  return (
    <ProjectShell narrow>
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          {t("Patrocinadores")}
        </h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          {t(
            "Publicar na Plura é gratuito para quem cria. Quem paga a plataforma são as organizações que a apoiam.",
          )}
        </p>
      </div>
      <Suspense fallback={<ProjectFallback />}>
        <Sponsors searchParams={searchParams} />
      </Suspense>
      <section className="text-pretty">
        <h2 className="font-heading text-xl font-bold tracking-tight">
          {t("As regras do conteúdo pago")}
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground">
          <li>
            {t(
              "Tudo o que é pago está identificado com a palavra Patrocinado e o nome de quem paga.",
            )}
          </li>
          <li>
            {t(
              "O ranking não se compra: a ordem dos projectos depende só dos apoios da comunidade.",
            )}
          </li>
          <li>{t("Nenhum projecto fica escondido por não pagar.")}</li>
          <li>{t("Um patrocinador não escolhe nem revê o que se publica.")}</li>
        </ul>
      </section>
      <section id="destaque" className="scroll-mt-24 text-pretty">
        <h2 className="font-heading text-xl font-bold tracking-tight">
          {t("Projectos em destaque")}
        </h2>
        <p className="mt-3 text-muted-foreground">
          {t(
            "Quem publica um projecto pode pagar para que apareça, durante um período, na página inicial, no topo de explorar e da sua categoria. É a única coisa que um criador pode pagar na Plura.",
          )}
        </p>
        <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground">
          <li>{t("Um projecto em destaque leva sempre as palavras Em destaque e Patrocinado.")}</li>
          <li>
            {t("O destaque não dá votos, não entra no ranking e não muda a ordem das listas.")}
          </li>
          <li>
            {t(
              "Só projectos já publicados e dentro das regras da comunidade podem ser destacados.",
            )}
          </li>
          <li>
            {t(
              "O pedido faz-se em Os meus projectos, e o valor é combinado com a equipa da Plura.",
            )}
          </li>
        </ul>
      </section>
    </ProjectShell>
  );
}
