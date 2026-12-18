import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { ProjectShell } from "@/features/projects/page-shell";
import { pageMeta } from "@/lib/seo";
import { faqGraph } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Sobre a Plura"),
    description: t(
      "O que é a Plura, quanto custa publicar, como funcionam os votos, o ranking semanal e os destaques pagos.",
    ),
    path: "/sobre",
  });
}

/** Written once and used twice: on the page and in what search engines read. */
const questions = [
  {
    question: "O que é a Plura?",
    answer:
      "A Plura é uma plataforma para publicar e descobrir produtos digitais feitos em Angola e pela diáspora angolana: aplicações, sites e serviços. Cada projecto tem a sua página, com descrição, imagens, ligações e quem o criou.",
  },
  {
    question: "Quanto custa publicar um projecto?",
    answer:
      "Nada. Publicar um projecto na Plura é gratuito para quem cria. Quem paga a plataforma são as organizações que a patrocinam e os espaços pagos, que estão sempre marcados.",
  },
  {
    question: "Quem pode publicar?",
    answer:
      "Qualquer pessoa com conta na Plura pode submeter um projecto. A equipa revê cada projecto antes de ele ficar público e pode pedir alterações.",
  },
  {
    question: "Como funcionam os votos?",
    answer:
      "Quem tem conta pode votar a favor ou contra cada projecto, e pode mudar ou retirar o voto quando quiser. O saldo de um projecto é a diferença entre os votos a favor e os votos contra. Quem cria um projecto não vota nele.",
  },
  {
    question: "Como funciona o ranking semanal?",
    answer:
      "O ranking de cada semana ordena os projectos que publicaram um anúncio nessa semana pelos apoios que esses anúncios receberam. A semana fecha na hora de Luanda e as semanas fechadas ficam guardadas para consulta.",
  },
  {
    question: "O que é um projecto em destaque?",
    answer:
      'É um projecto que paga para aparecer nos espaços de destaque durante um período. Está sempre marcado como "Em destaque" ou "Patrocinado", e o destaque não conta para o ranking nem altera os votos.',
  },
  {
    question: "A Plura é só para projectos feitos em Angola?",
    answer:
      "É para projectos com ligação a Angola: feitos no país, em qualquer província, ou por angolanos na diáspora. O mapa mostra os projectos por província e por país.",
  },
  {
    question: "O código da Plura é aberto?",
    answer: "Sim. A Plura é código aberto, sob a licença AGPL-3.0.",
  },
];

export default async function Page() {
  const t = await getTranslations();
  const localizedQuestions = questions.map(({ question, answer }) => ({
    question: t(question),
    answer: t(answer),
  }));

  return (
    <ProjectShell narrow>
      <JsonLd data={faqGraph(localizedQuestions)} />
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          {t("Sobre a Plura")}
        </h1>
        <p className="mt-2 max-w-2xl text-lg text-pretty text-muted-foreground">
          {t(
            "O lugar para publicar e descobrir produtos digitais feitos em Angola e pela diáspora.",
          )}
        </p>
      </div>
      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h2 className="font-heading text-xl font-bold tracking-tight">
          {t("Perguntas frequentes")}
        </h2>
        <dl className="mt-4 flex flex-col divide-y">
          {localizedQuestions.map((item) => (
            <div key={item.question} className="py-4 first:pt-0 last:pb-0">
              <dt className="font-heading font-bold">{item.question}</dt>
              <dd className="mt-1 max-w-2xl text-pretty text-muted-foreground">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/projectos">{t("Explorar projectos")}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/projectos/meus">{t("Publicar um projecto")}</Link>
        </Button>
      </div>
    </ProjectShell>
  );
}
