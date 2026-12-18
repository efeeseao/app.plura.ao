/** What can be behind the bell. The kind picks the icon; the text is stored with the notification. */
export const notificationKinds = [
  "comment",
  "reply",
  "vote",
  "credit",
  "team",
  "queue",
  "report",
  "badge",
  "announcement",
  "project-reminder",
  "rating-comment",
] as const;
export type NotificationKind = (typeof notificationKinds)[number];

export function kindOf(value: string): NotificationKind {
  return notificationKinds.find((kind) => kind === value) ?? "team";
}

/** How long read notifications are kept. */
export const KEEP_READ_DAYS = 90;
/** How many the bell shows before sending the person to the full page. */
export const BELL_SIZE = 6;
export const PAGE_SIZE = 50;

export function voteText(count: number, project: string): string {
  return count === 1
    ? `O projecto ${project} recebeu 1 novo apoio.`
    : `O projecto ${project} recebeu ${count} novos apoios.`;
}

export function reportText(count: number, project: string): string {
  return count === 1
    ? `Um comentário em ${project} foi denunciado.`
    : `Um comentário em ${project} foi denunciado ${count} vezes.`;
}

export function commentText(kind: "comment" | "reply", from: string, project: string): string {
  return kind === "reply"
    ? `${from} respondeu ao seu comentário em ${project}.`
    : `${from} comentou o projecto ${project}.`;
}

/** The number on the bell: exact up to nine, then "9+". Nothing when all is read. */
export function bellBadge(unread: number): string | null {
  if (unread <= 0) {
    return null;
  }
  return unread > 9 ? "9+" : String(unread);
}

export function bellLabel(unread: number): string {
  if (unread <= 0) {
    return "Notificações";
  }
  return unread === 1 ? "Notificações, 1 por ler" : `Notificações, ${unread} por ler`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const fullDate = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

/** "agora", "há 5 min", "há 3 h", "há 2 dias", then the date. */
export function timeAgo(date: Date, now: Date): string {
  const elapsed = now.getTime() - date.getTime();
  if (elapsed < MINUTE) {
    return "agora";
  }
  if (elapsed < HOUR) {
    return `há ${Math.floor(elapsed / MINUTE)} min`;
  }
  if (elapsed < DAY) {
    return `há ${Math.floor(elapsed / HOUR)} h`;
  }
  const days = Math.floor(elapsed / DAY);
  if (days < 7) {
    return days === 1 ? "há 1 dia" : `há ${days} dias`;
  }
  return fullDate.format(date);
}

/** Only addresses inside the site are ever followed from a notification. */
export function safeHref(href: string): string {
  return href.startsWith("/") && !href.startsWith("//") ? href : "/notificacoes";
}
