import { z } from "zod";

/** The most addresses invited in one go. */
export const INVITES_AT_ONCE = 100;

const address = z.string().max(254).pipe(z.email());

/**
 * The addresses in a block of text, one per line or separated by commas,
 * semicolons or spaces. Tidied, without repeats, and apart from what is not
 * an address, so that the team is told what was left out.
 */
export function parseAddresses(text: string): { valid: string[]; invalid: string[] } {
  const valid = new Set<string>();
  const invalid = new Set<string>();
  for (const piece of text.split(/[\s,;]+/)) {
    const value = piece.trim().toLowerCase();
    if (!value) {
      continue;
    }
    if (address.safeParse(value).success) {
      valid.add(value);
    } else {
      invalid.add(value);
    }
  }
  return { valid: [...valid], invalid: [...invalid] };
}

export const waitlistSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Esse endereço é demasiado longo.")
    .pipe(z.email("Escreva um endereço de email válido.")),
});
