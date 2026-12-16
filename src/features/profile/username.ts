import { z } from "zod";

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
/** Days someone must wait between two changes of username. */
export const USERNAME_CHANGE_COOLDOWN_DAYS = 30;

/**
 * Names that would be mistaken for a page of the site or for the team. They
 * cannot be taken as usernames, whatever case they are typed in.
 */
// prettier-ignore
const reserved = new Set([
  "admin", "administrador", "administrator", "ajuda", "api", "app", "apoio", "auth", "blog",
  "boas-vindas", "brand", "conta", "contacto", "contactos", "definicoes", "entrar", "equipa",
  "explorar", "help", "legal", "login", "logout", "marca", "moderacao", "moderador", "null",
  "oportunidades", "organizacoes", "pessoas", "plura", "privacidade", "projectos", "projetos",
  "publicar", "ranking", "rankings", "registar", "root", "sair", "seguranca", "security",
  "staff", "suporte", "support", "system", "termos", "undefined", "www",
]);

export function isReservedUsername(username: string): boolean {
  return reserved.has(username.toLowerCase());
}

/** 3 to 30 characters: lower-case letters, digits and "_", never at either end. */
const pattern = /^[a-z0-9](?:[a-z0-9_]*[a-z0-9])?$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(USERNAME_MIN, { error: `Use pelo menos ${USERNAME_MIN} caracteres.` })
  .max(USERNAME_MAX, { error: `Use no máximo ${USERNAME_MAX} caracteres.` })
  .regex(pattern, {
    error: 'Use só letras sem acento, números e "_", sem começar nem acabar em "_".',
  })
  .refine((value) => !isReservedUsername(value), { error: "Este nome está reservado." });

/**
 * A username made from someone's name: "Ana Paula dos Santos" gives
 * "anapauladossantos". Falls back to "membro" when nothing usable is left.
 */
export function usernameFromName(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 20);
  return base.length >= USERNAME_MIN && !isReservedUsername(base) ? base : "membro";
}

/** The candidates to try, in order, until one is free: the base, then the base with a number. */
export function usernameCandidates(name: string, attempts = 6): string[] {
  const base = usernameFromName(name);
  const numbered = Array.from({ length: attempts - 1 }, (_, index) =>
    `${base}${Math.floor(10 ** (index + 2) * Math.random())}`.slice(0, USERNAME_MAX),
  );
  return [base, ...numbered];
}

/** When the username can be changed again, or null when it can be changed now. */
export function usernameLockedUntil(changedAt: Date | null, now: Date): Date | null {
  if (!changedAt) {
    return null;
  }
  const until = new Date(changedAt.getTime() + USERNAME_CHANGE_COOLDOWN_DAYS * 86_400_000);
  return until > now ? until : null;
}
