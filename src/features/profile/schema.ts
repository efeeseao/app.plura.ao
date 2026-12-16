import { z } from "zod";

import { MIN_PASSWORD_LENGTH } from "@/features/auth/schemas";
import { usernameSchema } from "@/features/profile/username";

export const HEADLINE_MAX = 80;
export const BIO_MAX = 500;

/** The hosts each social link may point to. The website can be anywhere. */
const linkHosts = {
  websiteUrl: null,
  githubUrl: ["github.com", "www.github.com"],
  linkedinUrl: ["linkedin.com", "www.linkedin.com"],
} as const;

type LinkField = keyof typeof linkHosts;

const linkErrors: Record<LinkField, string> = {
  websiteUrl: "Escreva um endereço completo, como https://exemplo.com.",
  githubUrl: "Escreva o endereço do seu perfil, como https://github.com/nome.",
  linkedinUrl: "Escreva o endereço do seu perfil, como https://linkedin.com/in/nome.",
};

/**
 * A link someone puts on their profile, or nothing. Only https, with no
 * credentials in it, and on the right site: a profile link is shown to
 * everyone, so it must not be able to carry a script or pass for another site.
 */
const optionalLink = (field: LinkField) =>
  z
    .string()
    .trim()
    .max(200, { error: "Este endereço é demasiado longo." })
    // The browser checks the form and sends what the check produced, so the
    // server must also take "nothing" as it was already converted.
    .nullable()
    .transform((value, context) => {
      if (value === null || value === "") {
        return null;
      }
      // People paste "github.com/nome": accept it as https.
      const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      let url: URL;
      try {
        url = new URL(candidate);
      } catch {
        context.addIssue({ code: "custom", message: linkErrors[field] });
        return z.NEVER;
      }
      const hosts = linkHosts[field];
      const badHost = hosts
        ? !hosts.some((host) => host === url.hostname)
        : !url.hostname.includes(".");
      if (url.protocol !== "https:" || url.username || url.password || badHost) {
        context.addIssue({ code: "custom", message: linkErrors[field] });
        return z.NEVER;
      }
      return url.toString();
    });

/** Text that may be left empty: stored as null rather than "". Takes null too, as above. */
const optionalText = (max: number, error: string) =>
  z
    .string()
    .trim()
    .max(max, { error })
    .nullable()
    .transform((value) => (value === null || value === "" ? null : value));

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Escreva o seu nome." })
    .max(80, { error: "O nome não pode ter mais de 80 caracteres." }),
  username: usernameSchema,
  headline: optionalText(HEADLINE_MAX, `Use no máximo ${HEADLINE_MAX} caracteres.`),
  bio: optionalText(BIO_MAX, `Use no máximo ${BIO_MAX} caracteres.`),
  websiteUrl: optionalLink("websiteUrl"),
  githubUrl: optionalLink("githubUrl"),
  linkedinUrl: optionalLink("linkedinUrl"),
  showLocation: z.boolean(),
});

export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileValues = z.output<typeof profileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { error: "Escreva a palavra-passe actual." }),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, {
      error: `A palavra-passe precisa de pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    })
    .max(128, { error: "A palavra-passe não pode ter mais de 128 caracteres." }),
});

export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const deleteAccountSchema = z.object({
  /** The person types their username, to show they mean it. */
  confirmation: z.string().trim().toLowerCase(),
  /** Asked only of accounts that have one. */
  password: z.string().max(128).optional(),
});

export type DeleteAccountInput = z.input<typeof deleteAccountSchema>;
