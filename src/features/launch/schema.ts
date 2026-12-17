import { z } from "zod";

export const waitlistSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Esse endereço é demasiado longo.")
    .pipe(z.email("Escreva um endereço de email válido.")),
});
