import { z } from "zod";

export { supportsLabel } from "@/features/announcements/labels";

/** What an announcement can be. Each kind tells the community something different. */
export const announcementKinds = [
  {
    value: "presentation",
    label: "Apresentação",
    hint: "Para dar a conhecer o projecto, mesmo que ainda seja uma ideia ou uma lista de espera.",
  },
  {
    value: "first-version",
    label: "Primeira versão",
    hint: "A primeira vez que as pessoas o podem experimentar. Só se anuncia uma vez.",
  },
  {
    value: "major-update",
    label: "Actualização importante",
    hint: "Uma novidade que muda o que o projecto faz ou a quem serve.",
  },
] as const;
export type AnnouncementKind = (typeof announcementKinds)[number]["value"];
const kindValues = announcementKinds.map((kind) => kind.value) as [
  AnnouncementKind,
  ...AnnouncementKind[],
];

export function kindLabel(kind: string): string {
  return announcementKinds.find((item) => item.value === kind)?.label ?? kind;
}

export const TITLE_MIN = 5;
export const TITLE_MAX = 80;
export const BODY_MIN = 20;
export const BODY_MAX = 1000;

export const announcementSchema = z.object({
  projectId: z.string().min(1).max(64),
  kind: z.enum(kindValues, "Escolha o tipo de anúncio."),
  title: z
    .string()
    .trim()
    .min(TITLE_MIN, `Escreva um título com pelo menos ${TITLE_MIN} caracteres.`)
    .max(TITLE_MAX, `Use no máximo ${TITLE_MAX} caracteres no título.`),
  body: z
    .string()
    .trim()
    .min(BODY_MIN, `Conte o que há de novo, com pelo menos ${BODY_MIN} caracteres.`)
    .max(BODY_MAX, `Use no máximo ${BODY_MAX} caracteres.`),
});

const statusLabels: Record<string, string> = {
  "in-review": "Em revisão",
  published: "Publicado",
  rejected: "Não aceite",
  hidden: "Ocultado pela equipa",
};

export function announcementStatusLabel(status: string): string {
  return statusLabels[status] ?? status;
}

/** With these, there is nothing for people to try yet: not a first version. */
const NOT_USABLE = new Set(["", "unavailable", "waitlist"]);

interface Earlier {
  kind: string;
  status: string;
  weekKey: string | null;
}

/**
 * Why a project may not make this announcement now, or nothing when it may.
 * `earlier` are the announcements the project already has; a rejected one
 * never counts against it.
 */
export function announceRefusal(
  project: { status: string; availability: string | null },
  kind: AnnouncementKind,
  earlier: Earlier[],
  currentWeekKey: string,
): string | undefined {
  if (project.status !== "published") {
    return "Só um projecto publicado pode anunciar.";
  }
  const standing = earlier.filter((item) => item.status !== "rejected");
  if (standing.some((item) => item.status === "in-review")) {
    return "Este projecto já tem um anúncio em revisão.";
  }
  if (standing.some((item) => item.weekKey === currentWeekKey)) {
    return "Este projecto já anunciou esta semana. Pode voltar a anunciar a partir de segunda-feira.";
  }
  if (kind === "first-version") {
    if (standing.some((item) => item.kind === "first-version")) {
      return "A primeira versão só se anuncia uma vez. Para novidades, use Actualização importante.";
    }
    if (NOT_USABLE.has(project.availability ?? "")) {
      return "Uma primeira versão tem de se poder experimentar. Para uma ideia ou uma lista de espera, use Apresentação.";
    }
  }
  return undefined;
}

/** Why someone may not support an announcement, or nothing when they may. */
export function supportRefusal(
  announcement: {
    status: string;
    weekKey: string | null;
    project: { status: string; ownerId: string; creditedIds: string[] };
  } | null,
  userId: string,
  currentWeekKey: string,
): string | undefined {
  if (announcement?.status !== "published" || announcement.project.status !== "published") {
    return "Este anúncio já não está disponível.";
  }
  // Supports decide a week's ranking: once it closes, the count is final.
  if (announcement.weekKey !== currentWeekKey) {
    return "A semana deste anúncio já fechou. O número de apoios é o do fecho.";
  }
  const { ownerId, creditedIds } = announcement.project;
  if (ownerId === userId || creditedIds.includes(userId)) {
    return "Não pode apoiar um anúncio do seu projecto.";
  }
  return undefined;
}

/**
 * "2023-03" as "março de 2023", or nothing when it is not a month. Used for
 * "Disponível desde": the day would be false precision.
 */
export function formatMonth(value: string | null | undefined, locale = "pt-PT"): string | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value ?? "");
  if (!match) {
    return null;
  }
  if (locale !== "pt-PT") {
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${match[0]}-01T12:00:00Z`));
  }
  const months = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  return `${months[Number(match[2]) - 1] ?? ""} de ${match[1] ?? ""}`;
}

/** Whether "2023-03" is a real month that has already begun, not before 1990. */
export function isPastMonth(value: string, now: Date): boolean {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const current = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return year >= 1990 && value <= current;
}
