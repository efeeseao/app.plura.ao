import { z } from "zod";

/** The periods an owner can ask for. */
export const featureDurations = [
  { days: 7, label: "1 semana" },
  { days: 14, label: "2 semanas" },
  { days: 30, label: "1 mês" },
] as const;

const durationDays: readonly number[] = featureDurations.map((option) => option.days);

export function durationLabel(days: number): string {
  return (
    featureDurations.find((option) => option.days === days)?.label ??
    `${days} ${days === 1 ? "dia" : "dias"}`
  );
}

export const NOTE_MAX = 500;

export const featureRequestSchema = z.object({
  projectId: z.string().min(1).max(64),
  days: z.coerce
    .number({ error: "Escolha o período." })
    .refine((value) => durationDays.includes(value), { error: "Escolha o período." }),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, { error: `A nota leva até ${NOTE_MAX} caracteres.` }),
});

/** What the team fills in to approve a request, or to feature a project itself. */
export const featurePeriodSchema = z.object({
  startsOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Escolha o primeiro dia." })
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), {
      error: "Escolha um dia que exista.",
    }),
  days: z.coerce
    .number({ error: "Indique quantos dias." })
    .int({ error: "Os dias são um número inteiro." })
    .min(1, { error: "O destaque dura pelo menos 1 dia." })
    .max(365, { error: "O destaque dura no máximo 365 dias." }),
});

export type FeatureState =
  "requested" | "rejected" | "cancelled" | "scheduled" | "running" | "ended";

/** Where a feature stands at an instant. */
export function featureState(
  feature: { status: string; startsAt: Date | null; endsAt: Date | null },
  now: Date,
): FeatureState {
  if (feature.status === "requested" || feature.status === "rejected") {
    return feature.status;
  }
  if (feature.status !== "approved" || !feature.startsAt || !feature.endsAt) {
    return "cancelled";
  }
  if (feature.endsAt <= now) {
    return "ended";
  }
  return feature.startsAt > now ? "scheduled" : "running";
}

export const featureStateLabels: Record<FeatureState, string> = {
  requested: "Pedido em análise",
  rejected: "Pedido não aceite",
  cancelled: "Pedido cancelado",
  scheduled: "Agendado",
  running: "Em destaque",
  ended: "Terminado",
};

/** Whether a feature still holds the project's place: nothing else can be asked for meanwhile. */
export function isOpen(state: FeatureState): boolean {
  return state === "requested" || state === "scheduled" || state === "running";
}

/** Why this project cannot ask to be featured now, or nothing when it can. */
export function requestRefusal(
  project: { status: string },
  features: { status: string; startsAt: Date | null; endsAt: Date | null }[],
  now: Date,
): string | undefined {
  if (project.status !== "published") {
    return "Só um projecto publicado pode ser destacado.";
  }
  const states = features.map((feature) => featureState(feature, now));
  if (states.includes("requested")) {
    return "Este projecto já tem um pedido de destaque em análise.";
  }
  if (states.includes("running")) {
    return "Este projecto já está em destaque. Pode pedir outro período quando este terminar.";
  }
  if (states.includes("scheduled")) {
    return "Este projecto já tem um destaque agendado.";
  }
  return undefined;
}

/** The label every featured space carries: paid presence is never passed off as merit. */
export const FEATURED_LABEL = "Em destaque · Patrocinado";

/** Shuffles a list with the rolls given (numbers from 0 up to 1), leaving the original alone. */
export function shuffled<T>(items: readonly T[], roll: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.min(index, Math.floor(roll() * (index + 1)));
    const kept = result[index] as T;
    result[index] = result[other] as T;
    result[other] = kept;
  }
  return result;
}
