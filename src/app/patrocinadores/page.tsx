import { type Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { SponsorMark } from "@/features/promotions/display";
import { allSponsors } from "@/features/promotions/queries";
import { categoryName } from "@/lib/categories";

export const metadata: Metadata = {
  title: "Patrocinadores · Plura",
  description: "Quem apoia a Plura, e as regras do conteúdo pago na plataforma.",
};

async function Sponsors() {
  const sponsors = await allSponsors();
  const platform = sponsors.filter((sponsor) => !sponsor.category);
  const byCategory = sponsors.filter((sponsor) => sponsor.category);
  if (sponsors.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed px-5 py-10 text-center text-muted-foreground">
        A Plura ainda não tem patrocinadores.
      </p>
    );
  }
  return (
    <>
      {platform.length > 0 && (
        <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
          <h2 className="font-heading text-xl font-bold tracking-tight">Apoiam a plataforma</h2>
          <ul className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-6" data-sponsors="page">
            {platform.map((sponsor) => (
              <li key={sponsor.id}>
                <SponsorMark sponsor={sponsor} large />
              </li>
            ))}
          </ul>
        </section>
      )}
      {byCategory.length > 0 && (
        <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
          <h2 className="font-heading text-xl font-bold tracking-tight">Apoiam uma categoria</h2>
          <ul className="mt-4 flex flex-col divide-y">
            {byCategory.map((sponsor) => (
              <li key={sponsor.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <SponsorMark sponsor={sponsor} />
                <Link
                  href={`/projectos/categorias/${sponsor.category ?? ""}`}
                  className="text-sm text-muted-foreground underline underline-offset-4"
                >
                  {categoryName(sponsor.category ?? "") ?? sponsor.category}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <ProjectShell narrow>
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Patrocinadores</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          Publicar na Plura é gratuito para quem cria. Quem paga a plataforma são as organizações
          que a apoiam.
        </p>
      </div>
      <Suspense fallback={<ProjectFallback />}>
        <Sponsors />
      </Suspense>
      <section className="text-pretty">
        <h2 className="font-heading text-xl font-bold tracking-tight">
          As regras do conteúdo pago
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground">
          <li>
            Tudo o que é pago está identificado com a palavra Patrocinado e o nome de quem paga.
          </li>
          <li>
            O ranking não se compra: a ordem dos projectos depende só dos apoios da comunidade.
          </li>
          <li>Nenhum projecto fica escondido por não pagar.</li>
          <li>Um patrocinador não escolhe nem revê o que se publica.</li>
        </ul>
      </section>
    </ProjectShell>
  );
}
