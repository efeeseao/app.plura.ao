/**
 * What the terms and the privacy policy share. The texts themselves are in
 * the two pages. They describe what the code does: when the code changes
 * what is collected, kept or sent elsewhere, change the text and this date.
 */

/** The day the texts last changed, as YYYY-MM-DD. */
export const LEGAL_UPDATED = "2026-12-17";

/** Where questions and requests about the terms and about personal data are sent. */
export const LEGAL_CONTACT = "ola@plura.ao";

/** The date as a person in Angola reads it: "17 de Dezembro de 2026". */
export function legalDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const months = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];
  const name = month === undefined ? undefined : months[month - 1];
  if (!year || !day || !name) {
    return iso;
  }
  return `${day} de ${name} de ${year}`;
}

/** A section's title as an address fragment: "Os seus direitos" becomes "os-seus-direitos". */
export function sectionId(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
