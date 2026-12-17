import type { Email } from "@/lib/email";

/** Invites one of the first creators to come in before the site opens. */
export function inviteEmail(to: string, siteUrl: string): Email {
  return {
    to,
    subject: "Convite para entrar na Plura antes da abertura",
    text: [
      "Olá,",
      "",
      "A equipa da Plura convida-o a entrar antes da abertura ao público.",
      "",
      "A Plura é o lugar para publicar e descobrir produtos digitais feitos em Angola e pela diáspora. Queremos que o seu projecto já lá esteja no dia em que abrirmos.",
      "",
      "Crie a sua conta com este endereço de email, que é o que está convidado:",
      "",
      `${siteUrl}/registar`,
      "",
      "Depois de entrar, pode publicar o seu projecto. Os primeiros 100 projectos publicados recebem o distintivo de Pioneiro.",
      "",
      "Se não esperava este convite, ignore este email: nada foi criado em seu nome.",
      "",
      "Equipa Plura",
    ].join("\n"),
  };
}

/** Tells someone on the waiting list that the site opened. Sent once. */
export function launchEmail(to: string, siteUrl: string): Email {
  return {
    to,
    subject: "A Plura já abriu",
    text: [
      "Olá,",
      "",
      "Pediu para ser avisado quando a Plura abrisse. Já abriu.",
      "",
      "A Plura é o lugar para publicar e descobrir produtos digitais feitos em Angola e pela diáspora. Pode explorar os projectos, votar e publicar o seu:",
      "",
      siteUrl,
      "",
      "Recebe este email porque deixou o seu endereço na lista de espera. É o único que lhe enviamos por esse motivo.",
      "",
      "Equipa Plura",
    ].join("\n"),
  };
}
