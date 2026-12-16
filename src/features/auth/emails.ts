import type { Email } from "@/lib/email";

const SIGNATURE = "Plura\nIdeias que conectam.";

/** "Olá, Ana." from a full name, or a plain greeting when there is none. */
function greeting(name: string | undefined) {
  const first = name?.trim().split(/\s+/)[0];
  return first ? `Olá, ${first}.` : "Olá.";
}

export function verificationEmail(user: { email: string; name?: string }, url: string): Email {
  return {
    to: user.email,
    subject: "Confirme o seu email na Plura",
    text: [
      greeting(user.name),
      "Para activar a sua conta na Plura, confirme este endereço de email:",
      url,
      "O link é válido durante 1 hora. Se não criou uma conta, ignore este email.",
      SIGNATURE,
    ].join("\n\n"),
  };
}

export function passwordResetEmail(user: { email: string; name?: string }, url: string): Email {
  return {
    to: user.email,
    subject: "Repor a palavra-passe da Plura",
    text: [
      greeting(user.name),
      "Recebemos um pedido para repor a palavra-passe da sua conta. Escolha uma nova aqui:",
      url,
      "O link é válido durante 1 hora. Se não fez este pedido, ignore este email: a sua palavra-passe não muda.",
      SIGNATURE,
    ].join("\n\n"),
  };
}

/** Sent after the password is changed in the settings, in case it was not the owner. */
export function passwordChangedEmail(user: { email: string; name?: string }, url: string): Email {
  return {
    to: user.email,
    subject: "A sua palavra-passe da Plura foi alterada",
    text: [
      greeting(user.name),
      "A palavra-passe da sua conta na Plura acabou de ser alterada, e as sessões noutros dispositivos foram terminadas.",
      "Se não foi você, reponha a palavra-passe agora:",
      url,
      SIGNATURE,
    ].join("\n\n"),
  };
}

/** Sent to someone named as a creator of a project. The credit is public only if they accept. */
export function creditInviteEmail(
  user: { email: string; name?: string },
  invite: { from: string; project: string; role: string; url: string },
): Email {
  return {
    to: user.email,
    subject: `${invite.from} indicou-o como criador de ${invite.project}`,
    text: [
      greeting(user.name),
      `${invite.from} indicou-o na Plura como criador do projecto ${invite.project}, com o papel "${invite.role}".`,
      "O crédito só fica público se aceitar. Pode aceitar ou recusar aqui:",
      invite.url,
      SIGNATURE,
    ].join("\n\n"),
  };
}

/** Sent to a project's owner about a new comment, or to a comment's author about a reply. */
export function commentEmail(
  user: { email: string; name?: string },
  comment: {
    kind: "comment" | "reply";
    from: string;
    project: string;
    excerpt: string;
    url: string;
    settingsUrl: string;
  },
): Email {
  const reply = comment.kind === "reply";
  return {
    to: user.email,
    subject: reply
      ? `${comment.from} respondeu ao seu comentário em ${comment.project}`
      : `${comment.from} comentou o projecto ${comment.project}`,
    text: [
      greeting(user.name),
      reply
        ? `${comment.from} respondeu ao seu comentário no projecto ${comment.project}:`
        : `${comment.from} comentou o seu projecto ${comment.project}:`,
      `"${comment.excerpt}"`,
      `Ver e responder:\n${comment.url}`,
      `Para deixar de receber estes emails, mude as preferências:\n${comment.settingsUrl}`,
      SIGNATURE,
    ].join("\n\n"),
  };
}

/**
 * Sent when the team decides something about a person's project, comment or
 * account. Nobody is sanctioned in secret: the reason goes with it.
 */
export function teamNoticeEmail(
  user: { email: string; name?: string },
  notice: { subject: string; message: string; reason?: string; url?: string },
): Email {
  return {
    to: user.email,
    subject: notice.subject,
    text: [
      greeting(user.name),
      notice.message,
      ...(notice.reason ? [`Motivo indicado pela equipa:\n"${notice.reason}"`] : []),
      ...(notice.url ? [notice.url] : []),
      "Se acha que houve engano, responda a este email.",
      SIGNATURE,
    ].join("\n\n"),
  };
}

/** Sent instead of a verification when someone signs up with an email that already has an account. */
export function existingAccountEmail(
  user: { email: string; name?: string },
  signInUrl: string,
): Email {
  return {
    to: user.email,
    subject: "Já tem uma conta na Plura",
    text: [
      greeting(user.name),
      "Alguém tentou criar uma conta na Plura com este email, mas já existe uma. Se foi você, basta entrar:",
      signInUrl,
      "Se não se lembra da palavra-passe, pode repô-la na página de entrada. Se não foi você, ignore este email.",
      SIGNATURE,
    ].join("\n\n"),
  };
}
