import type { Metadata } from "next";

import { Link } from "@/components/link";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import type { Translate } from "@/features/i18n/translate";
import { LegalContact, LegalPage, type LegalSection } from "@/features/legal/legal-page";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Termos de utilização"),
    description: t(
      "As regras para usar a Plura: quem pode ter conta, o que pode publicar, como funcionam os votos, a moderação e os espaços pagos.",
    ),
    path: "/termos",
  });
}

const sections = (t: Translate): LegalSection[] => [
  {
    title: "O que é a Plura",
    body: (
      <>
        <p>
          {t(
            "A Plura é uma plataforma para publicar e descobrir produtos digitais feitos em Angola e pela diáspora angolana. Estes termos são o acordo entre si e a equipa que opera a Plura. Ao criar conta ou ao usar o site, aceita-os.",
          )}
        </p>
        <p>
          {t(
            "Ver projectos, o ranking e o mapa não exige conta. Publicar, votar, comentar, guardar favoritos e denunciar exigem.",
          )}
        </p>
      </>
    ),
  },
  {
    title: "A sua conta",
    body: (
      <ul>
        <li>{t("Para ter conta tem de ter pelo menos 18 anos.")}</li>
        <li>
          {t(
            "Uma conta é de uma pessoa. Não crie contas em nome de outra pessoa, nem várias contas para si.",
          )}
        </li>
        <li>
          {t(
            "Os dados que indica devem ser verdadeiros. O nome de utilizador não pode fazer-se passar por outra pessoa ou organização.",
          )}
        </li>
        <li>
          {t(
            "É responsável por guardar a sua palavra-passe e pelo que é feito com a sua conta. Se suspeitar de acesso indevido, mude a palavra-passe e termine as outras sessões nas definições.",
          )}
        </li>
        <li>{t("Pode apagar a sua conta quando quiser, nas definições.")}</li>
      </ul>
    ),
  },
  {
    title: "O que publica",
    body: (
      <>
        <p>
          <strong>{t("O conteúdo é seu.")}</strong>
          {t(
            " Os projectos, textos, imagens e comentários que publica continuam a pertencer-lhe. Ao publicá-los, autoriza a Plura a mostrá-los no site, em imagens de partilha, em resultados de pesquisa e na divulgação da própria plataforma, enquanto estiverem publicados.",
          )}
        </p>
        <p>{t("Ao publicar, garante que:")}</p>
        <ul>
          <li>{t("tem o direito de publicar esse conteúdo, incluindo logótipos e imagens;")}</li>
          <li>
            {t(
              "o projecto é seu, ou tem autorização de quem o criou para o apresentar. Submeter um projecto não é reclamar a sua autoria;",
            )}
          </li>
          <li>
            {t(
              "a descrição é honesta. A fase, a localização, a equipa e a ligação a Angola são declarações suas, e a Plura mostra-as como tal, sem as verificar;",
            )}
          </li>
          <li>
            {t(
              "só credita como criador quem aceitou esse crédito. O crédito só fica público depois de a pessoa o aceitar.",
            )}
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "O que não é permitido",
    body: (
      <ul>
        <li>
          {t(
            "Conteúdo ilegal, ofensivo, discriminatório, enganoso, ou que viole direitos de outros.",
          )}
        </li>
        <li>
          {t("Spam, projectos falsos e projectos sem ligação a Angola ou à diáspora angolana.")}
        </li>
        <li>
          {t(
            "Manipular votos ou o ranking: várias contas, troca ou compra de votos, votos automatizados.",
          )}
        </li>
        <li>{t("Fazer-se passar por outra pessoa, projecto ou organização.")}</li>
        <li>{t("Assediar, ameaçar ou expor dados pessoais de outras pessoas.")}</li>
        <li>
          {t(
            "Recolher dados do site de forma automática para fins que estes termos não permitem, tentar aceder a contas ou áreas que não são suas, ou perturbar o funcionamento do site.",
          )}
        </li>
      </ul>
    ),
  },
  {
    title: "Votos, apoios e ranking",
    body: (
      <>
        <p>
          {t(
            "Cada pessoa vota uma vez em cada projecto e pode mudar ou retirar o voto. O ranking semanal ordena os projectos pelos apoios aos anúncios dessa semana e fecha na hora de Luanda.",
          )}
        </p>
        <p>
          {t(
            "O ranking mede popularidade, não qualidade. A equipa pode invalidar votos que considere resultado de abuso. Um voto invalidado não é apagado, e a decisão pode ser revertida.",
          )}
        </p>
        <p>
          <strong>{t("O ranking não se compra.")}</strong>
          {t(" Nenhum pagamento altera votos, apoios ou posições.")}
        </p>
      </>
    ),
  },
  {
    title: "Revisão e moderação",
    body: (
      <>
        <p>
          {t(
            "A equipa pode rever projectos e anúncios antes de ficarem públicos, pedir alterações ou rejeitá-los. Pode ocultar projectos, comentários e contas, e banir contas que violem estes termos.",
          )}
        </p>
        <ul>
          <li>
            {t(
              "Toda a rejeição e toda a sanção trazem o motivo por escrito, que lhe é comunicado.",
            )}
          </li>
          <li>
            {t("Ninguém é sancionado em segredo: se o seu conteúdo for ocultado, é avisado.")}
          </li>
          <li>{t("Todas as acções da equipa ficam registadas.")}</li>
        </ul>
        <p>
          {t("Se não concordar com uma decisão, escreva para ")}
          <LegalContact />
          {t(". Qualquer pessoa com conta pode denunciar um projecto, um comentário ou um perfil.")}
        </p>
      </>
    ),
  },
  {
    title: "Espaços pagos",
    body: (
      <>
        <p>
          {t(
            'Publicar um projecto é gratuito. A Plura tem espaços pagos: patrocínios, publicidade e destaque de projectos. Estão sempre identificados como "Patrocinado" ou "Em destaque" e não entram no ranking.',
          )}
        </p>
        <p>
          {t(
            "Um pedido de destaque é analisado pela equipa, que o pode recusar. As condições e o pagamento de cada destaque ou patrocínio são acordados directamente com a equipa, fora do site.",
          )}
        </p>
      </>
    ),
  },
  {
    title: "Ligações para fora da Plura",
    body: (
      <p>
        {t(
          "As páginas dos projectos têm ligações para sites e aplicações de terceiros. A Plura não os controla e não responde pelo que oferecem, pelo que cobram ou pelo modo como tratam os seus dados. Um projecto estar publicado na Plura não é uma recomendação nem uma garantia.",
        )}
      </p>
    ),
  },
  {
    title: "O site e o seu código",
    body: (
      <>
        <p>
          {t(
            "O código da Plura é aberto, sob a licença AGPL-3.0. O nome Plura, o logótipo e a identidade visual não fazem parte dessa licença: as regras de uso estão na",
          )}{" "}
          <Link href="/brand">{t("página da marca")}</Link>.
        </p>
        <p>
          {t(
            "O site é disponibilizado tal como está. A equipa trabalha para o manter disponível e correcto, mas não garante que funcione sem interrupções nem erros, e pode alterar ou retirar funcionalidades.",
          )}
        </p>
      </>
    ),
  },
  {
    title: "Responsabilidade",
    body: (
      <p>
        {t(
          "Cada pessoa responde pelo conteúdo que publica. Na medida em que a lei o permita, a Plura não responde por danos que resultem do conteúdo publicado por utilizadores, de negócios feitos entre utilizadores ou com os projectos listados, nem de interrupções do serviço.",
        )}
      </p>
    ),
  },
  {
    title: "Fim da conta",
    body: (
      <p>
        {t(
          "Pode apagar a sua conta a qualquer momento. A equipa pode ocultar ou banir uma conta que viole estes termos, com o motivo comunicado por escrito. A",
        )}{" "}
        <Link href="/privacidade">{t("política de privacidade")}</Link>
        {t(" explica o que acontece aos seus dados quando a conta termina.")}
      </p>
    ),
  },
  {
    title: "Alterações a estes termos",
    body: (
      <p>
        {t(
          "Estes termos podem mudar. A data no topo desta página indica a última alteração. Quando a mudança for relevante, avisamos no site ou por email antes de entrar em vigor. Continuar a usar a Plura depois disso significa aceitar os termos alterados.",
        )}
      </p>
    ),
  },
  {
    title: "Lei aplicável e contacto",
    body: (
      <>
        <p>
          {t(
            "Estes termos regem-se pela lei da República de Angola. Os litígios que não se resolvam por acordo cabem aos tribunais angolanos competentes.",
          )}
        </p>
        <p>
          {t("Para qualquer questão sobre estes termos: ")}
          <LegalContact />.
        </p>
      </>
    ),
  },
];

export default async function Page() {
  const t = await getTranslations();

  return (
    <LegalPage
      title={t("Termos de utilização")}
      lead={t("As regras para usar a Plura, escritas para serem lidas.")}
      sections={sections(t)}
      other={{ href: "/privacidade", label: t("a política de privacidade") }}
    />
  );
}
