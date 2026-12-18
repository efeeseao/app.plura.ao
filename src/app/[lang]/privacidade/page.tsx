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
    title: t("Política de privacidade"),
    description: t(
      "Que dados pessoais a Plura recolhe, para quê, onde ficam guardados, com quem são partilhados e como exercer os seus direitos.",
    ),
    path: "/privacidade",
  });
}

const sections = (t: Translate): LegalSection[] => [
  {
    title: "Em poucas palavras",
    body: (
      <ul>
        <li>
          {t("Recolhemos o que é preciso para a sua conta funcionar e para o site ser seguro.")}
        </li>
        <li>{t("O seu email nunca é público e não é vendido nem cedido para publicidade.")}</li>
        <li>
          {t(
            "Não usamos cookies de publicidade nem ferramentas de análise de terceiros. As visitas são contadas sem guardar quem visitou.",
          )}
        </li>
        <li>{t("Pode ver, corrigir e apagar os seus dados nas definições da conta.")}</li>
      </ul>
    ),
  },
  {
    title: "Quem trata os seus dados",
    body: (
      <p>
        {t(
          "A equipa que opera a Plura é a responsável pelo tratamento dos dados pessoais descritos aqui. Para qualquer pedido ou dúvida sobre os seus dados, escreva para ",
        )}
        <LegalContact />.
      </p>
    ),
  },
  {
    title: "Que dados recolhemos",
    body: (
      <>
        <p>
          <strong>{t("O que nos dá ao criar conta.")}</strong>
          {t(
            " Nome, email e palavra-passe. A palavra-passe é guardada cifrada, de modo que nem a equipa a consegue ler. Se entrar com Google ou GitHub, recebemos desse serviço o seu nome, o email e a fotografia de perfil.",
          )}
        </p>
        <p>
          <strong>{t("O que responde nas boas-vindas.")}</strong>
          {t(
            " Os perfis com que se identifica, os seus objectivos, onde vive (província, ou país e província de origem se estiver na diáspora) e como conheceu a Plura.",
          )}
        </p>
        <p>
          <strong>{t("O que publica.")}</strong>
          {t(
            " O seu perfil público (nome, nome de utilizador, fotografia, apresentação, ligações), os projectos, os anúncios e os comentários.",
          )}
        </p>
        <p>
          <strong>{t("O que faz no site.")}</strong>
          {t(" Votos, apoios, favoritos, denúncias, notificações e preferências.")}
        </p>
        <p>
          <strong>{t("Dados técnicos da sessão.")}</strong>
          {t(
            " Cada vez que entra, guardamos o endereço IP e o tipo de navegador dessa sessão, para a poder reconhecer e terminar nas definições e para detectar abusos.",
          )}
        </p>
        <p>
          <strong>{t("Lista de espera e convites.")}</strong>
          {t(
            " Se deixou o email para ser avisado da abertura, ou se a equipa o convidou a entrar antes, guardamos esse email.",
          )}
        </p>
      </>
    ),
  },
  {
    title: "Como contamos visitas",
    body: (
      <>
        <p>
          {t(
            "Medimos as visitas à Plura e aos projectos, os cliques nas ligações e as visualizações de espaços pagos. Na página inicial mostramos o total de visitas, com uma contagem por pessoa por dia, e quantos países estão representados:",
          )}
        </p>
        <ul>
          <li>
            {t(
              "cada visitante é transformado num código que só vale para esse dia e que não permite chegar ao endereço IP nem à pessoa;",
            )}
          </li>
          <li>
            {t(
              "quando o alojamento indica a localização aproximada, guardamos apenas o código do país;",
            )}
          </li>
          <li>
            {t(
              "os robôs e a equipa ficam de fora. Nas métricas de um projecto, também excluímos os seus criadores.",
            )}
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Para que usamos os dados",
    body: (
      <ul>
        <li>
          <strong>{t("Prestar o serviço:")}</strong>
          {t(" criar e manter a sua conta, mostrar o que publica, registar votos e comentários.")}
        </li>
        <li>
          <strong>{t("Escrever-lhe:")}</strong>
          {t(
            " emails de confirmação de conta, recuperação de palavra-passe, decisões da equipa sobre o seu conteúdo, e os avisos de actividade que pode desligar nas preferências.",
          )}
        </li>
        <li>
          <strong>{t("Segurança e integridade:")}</strong>
          {t(
            " limitar tentativas repetidas, detectar contas que manipulam votos, moderar conteúdo.",
          )}
        </li>
        <li>
          <strong>{t("Perceber como a Plura é usada:")}</strong>
          {t(" números agregados, como quantas pessoas vieram de cada província ou por que canal.")}
        </li>
      </ul>
    ),
  },
  {
    title: "O que é público e o que não é",
    body: (
      <>
        <p>
          <strong>{t("Público:")}</strong>
          {t(
            " o seu perfil, os projectos publicados, os anúncios, os comentários, os créditos de criador que aceitou e os distintivos. Estas páginas podem aparecer em motores de pesquisa e em assistentes de pesquisa.",
          )}
        </p>
        <p>
          <strong>{t("Nunca público:")}</strong>
          {t(
            " o email, a palavra-passe, as respostas das boas-vindas, os favoritos, as denúncias que fez, as métricas dos seus projectos e os dados das sessões.",
          )}
        </p>
        <p>
          {t(
            "Os contadores de votos são públicos. A equipa de moderação tem acesso aos dados necessários para rever conteúdo e investigar abusos, incluindo o email e os dados das sessões.",
          )}
        </p>
      </>
    ),
  },
  {
    title: "Cookies e armazenamento no navegador",
    body: (
      <>
        <p>{t("A Plura só usa o que é necessário para funcionar:")}</p>
        <ul>
          <li>{t("um cookie de sessão, para o manter com a conta aberta;")}</li>
          <li>
            {t(
              "cookies de curta duração que guardam um voto ou um favorito feito antes de entrar, para o registar quando entrar;",
            )}
          </li>
          <li>{t("a preferência de tema claro ou escuro, guardada no seu navegador.")}</li>
        </ul>
        <p>
          {t(
            "Não há cookies de publicidade nem de seguimento entre sites. Por isso o site não mostra um pedido de consentimento de cookies.",
          )}
        </p>
      </>
    ),
  },
  {
    title: "Onde ficam os dados, e com quem",
    body: (
      <>
        <p>
          {t(
            "Para funcionar, a Plura usa serviços de outras empresas, que tratam dados por nossa conta e só para esse fim:",
          )}
        </p>
        <ul>
          <li>
            <strong>{t("Vercel:")}</strong>
            {t(" alojamento do site.")}
          </li>
          <li>
            <strong>{t("Neon:")}</strong>
            {t(" base de dados.")}
          </li>
          <li>
            <strong>{t("UploadThing:")}</strong>
            {t(" imagens que carrega (fotografia, logótipos, galerias).")}
          </li>
          <li>
            <strong>{t("Resend:")}</strong>
            {t(" envio de emails.")}
          </li>
          <li>
            <strong>{t("Google e GitHub:")}</strong>
            {t(" só se escolher entrar com um deles.")}
          </li>
        </ul>
        <p>
          {t(
            "Estes serviços guardam dados fora de Angola, sobretudo nos Estados Unidos da América. Ao criar conta, aceita essa transferência, necessária para o serviço ser prestado.",
          )}
        </p>
        <p>
          {t("Não vendemos dados pessoais. Só os entregamos a autoridades quando a lei o obrigar.")}
        </p>
      </>
    ),
  },
  {
    title: "Durante quanto tempo",
    body: (
      <ul>
        <li>{t("Os dados da conta ficam enquanto a conta existir.")}</li>
        <li>
          <strong>{t("Quando apaga a conta,")}</strong>
          {t(
            " são apagados o perfil, os seus projectos e as respectivas imagens, os votos, os favoritos, as sessões e as respostas das boas-vindas. Um comentário seu que tenha respostas pode ficar na conversa sem o seu nome.",
          )}
        </li>
        <li>
          {t(
            "O registo das acções da equipa e os rankings das semanas já fechadas não são reescritos.",
          )}
        </li>
        <li>
          {t(
            "Os contadores de visitas não têm dados pessoais e ficam. Os códigos diários de visitante deixam de poder ser ligados a qualquer pessoa quando o dia acaba.",
          )}
        </li>
        <li>{t("O email da lista de espera é usado para um único aviso, o da abertura.")}</li>
      </ul>
    ),
  },
  {
    title: "Os seus direitos",
    body: (
      <>
        <p>
          {t(
            "Nos termos da Lei n.º 22/11, de 17 de Junho (Lei da Protecção de Dados Pessoais), tem direito a saber que dados temos sobre si, a corrigi-los, a pedir que sejam apagados e a opor-se a que sejam tratados.",
          )}
        </p>
        <ul>
          <li>
            <strong>{t("Ver e corrigir:")}</strong>
            {t(" nas ")}
            <Link href="/definicoes">{t("definições")}</Link>
            {t(" da conta.")}
          </li>
          <li>
            <strong>{t("Deixar de receber avisos:")}</strong>
            {t(" nas preferências.")}
          </li>
          <li>
            <strong>{t("Apagar:")}</strong>
            {t(' em Definições, Conta, "Apagar a conta".')}
          </li>
          <li>
            <strong>{t("Qualquer outro pedido,")}</strong>
            {t(
              " incluindo sair da lista de espera ou receber uma cópia dos seus dados: escreva para ",
            )}
            <LegalContact />
            {t(". Respondemos no prazo de 30 dias.")}
          </li>
        </ul>
        <p>
          {t(
            "Se considerar que os seus dados não estão a ser bem tratados, pode apresentar queixa à Agência de Protecção de Dados (APD).",
          )}
        </p>
      </>
    ),
  },
  {
    title: "Menores",
    body: (
      <p>
        {t(
          "A Plura é para maiores de 18 anos. Não recolhemos conscientemente dados de menores. Se souber de uma conta de um menor, avise-nos para a removermos.",
        )}
      </p>
    ),
  },
  {
    title: "Segurança",
    body: (
      <p>
        {t(
          "As ligações ao site são cifradas, as palavras-passe são guardadas cifradas e o acesso da equipa aos dados é limitado e registado. Nenhum sistema é infalível: se houver um incidente que afecte os seus dados, avisamos.",
        )}
      </p>
    ),
  },
  {
    title: "Alterações a esta política",
    body: (
      <p>
        {t(
          "Esta política muda quando mudar o que a Plura faz com os dados. A data no topo indica a última alteração, e as mudanças relevantes são avisadas no site ou por email.",
        )}
      </p>
    ),
  },
];

export default async function Page() {
  const t = await getTranslations();

  return (
    <LegalPage
      title={t("Política de privacidade")}
      lead={t("Que dados a Plura recolhe, para quê, e o que pode fazer quanto a isso.")}
      sections={sections(t)}
      other={{ href: "/termos", label: t("os termos de utilização") }}
    />
  );
}
