const EMAIL_NOT_VERIFIED =
  "Falta confirmar o seu email. Enviámos-lhe um novo link: abra-o e volte a entrar.";

/**
 * What to tell the person for each error code Better Auth returns. Wrong email
 * and wrong password share one message on purpose: the form must not say
 * which of the two was wrong.
 */
const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "O email ou a palavra-passe não estão certos.",
  INVALID_EMAIL: "Escreva um email válido, como nome@exemplo.com.",
  INVALID_PASSWORD: "O email ou a palavra-passe não estão certos.",
  EMAIL_NOT_VERIFIED,
  PASSWORD_TOO_SHORT: "A palavra-passe é demasiado curta.",
  PASSWORD_TOO_LONG: "A palavra-passe é demasiado longa.",
  INVALID_TOKEN: "Este link já não é válido. Peça um novo para repor a palavra-passe.",
  PROVIDER_NOT_FOUND: "Esta forma de entrar não está disponível.",
};

export const UNKNOWN_ERROR = "Não foi possível concluir. Tente outra vez daqui a pouco.";

export function authErrorMessage(code: string | undefined): string {
  return (code && messages[code]) ?? UNKNOWN_ERROR;
}

/** Messages for the `?error=` that Better Auth adds when a link or an OAuth return fails. */
export function callbackErrorMessage(code: string): string {
  const known: Record<string, string> = {
    INVALID_TOKEN: "Este link já não é válido. Peça um novo.",
    TOKEN_EXPIRED: "Este link expirou. Peça um novo.",
    access_denied: "A entrada foi cancelada.",
    TOO_MANY_ATTEMPTS: "Demasiadas tentativas. Tente outra vez daqui a alguns minutos.",
    PROVIDER_NOT_CONFIGURED:
      "Esta forma de entrar ainda não está configurada. Use o email e a palavra-passe.",
    PROVIDER_NOT_FOUND: "Esta forma de entrar não está disponível.",
    ACCOUNT_BANNED:
      "Esta conta foi banida pela equipa da Plura e já não pode entrar. O motivo foi enviado por email.",
    email_not_verified: EMAIL_NOT_VERIFIED,
    account_not_linked:
      "Entre pelo método que já usa nesta conta e associe o novo em Definições → Segurança.",
  };
  return known[code] ?? "Não foi possível entrar. Tente outra vez.";
}
