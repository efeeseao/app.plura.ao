import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 10;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Escreva um email válido, como nome@exemplo.com." }));

const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH, {
    error: `A palavra-passe precisa de pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
  })
  .max(128, { error: "A palavra-passe não pode ter mais de 128 caracteres." });

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Escreva o seu nome." })
    .max(80, { error: "O nome não pode ter mais de 80 caracteres." }),
  email,
  password: newPassword,
});

export const signInSchema = z.object({
  email,
  // Only "not empty": the rules for new passwords must never lock out an old one.
  password: z.string().min(1, { error: "Escreva a sua palavra-passe." }),
});

export const requestResetSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: newPassword,
});

export const providerSchema = z.enum(["google", "github"]);
export type Provider = z.infer<typeof providerSchema>;

export type SignUpInput = z.input<typeof signUpSchema>;
export type SignInInput = z.input<typeof signInSchema>;
export type RequestResetInput = z.input<typeof requestResetSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
