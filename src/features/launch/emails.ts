import type { Email } from "@/lib/email";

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
