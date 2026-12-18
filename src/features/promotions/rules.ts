import { z } from "zod";

import { type Translate, translations } from "@/features/i18n/translate";
import { categoryName } from "@/lib/categories";
import { parseHttpsUrl } from "@/lib/urls";

/** The spaces of the site a promotion can take. */
export const slots = [
  {
    value: "banner",
    label: "Faixa no topo",
    hint: "Uma linha acima de todas as páginas. Só título e ligação.",
  },
  {
    value: "carousel",
    label: "Carrossel da página inicial",
    hint: "Diapositivos no topo da página inicial. Pede imagem.",
  },
  {
    value: "card",
    label: "Cartão nas listas",
    hint: "Um cartão entre os projectos, em explorar e categorias, e ao lado de cada projecto.",
  },
] as const;

export type Slot = (typeof slots)[number]["value"];

const slotValues = slots.map((slot) => slot.value) as [Slot, ...Slot[]];

export function slotLabel(slot: string): string {
  return slots.find((item) => item.value === slot)?.label ?? slot;
}

const HOUR_MS = 60 * 60 * 1000;

/** The first instant of a day ("2026-12-17") on Luanda's clock (UTC+1, all year). */
export function startOfDay(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - HOUR_MS);
}

/** The first instant after a day: a promotion that ends on a day runs through all of it. */
export function endOfDay(day: string): Date {
  return new Date(startOfDay(day).getTime() + 24 * HOUR_MS);
}

/** The day an instant falls in, on Luanda's clock, as a date field wants it. */
export function dayOf(instant: Date): string {
  return new Date(instant.getTime() + HOUR_MS).toISOString().slice(0, 10);
}

/** The last day a promotion runs, from the instant it stops. */
export function lastDayOf(endsAt: Date): string {
  return dayOf(new Date(endsAt.getTime() - 1));
}

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Escolha uma data." })
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), {
    error: "Escolha uma data que exista.",
  });

const link = (message: string) =>
  z
    .string()
    .trim()
    .transform((value, context) => {
      const url = parseHttpsUrl(value);
      if (!url) {
        context.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return url;
    });

const image = z
  .string()
  .trim()
  .transform((value, context) => {
    if (value === "") {
      return null;
    }
    const url = parseHttpsUrl(value);
    if (!url) {
      context.addIssue({
        code: "custom",
        message: "O endereço da imagem tem de começar por https://.",
      });
      return z.NEVER;
    }
    return url;
  });

const position = z.coerce
  .number({ error: "A posição é um número." })
  .int({ error: "A posição é um número inteiro." })
  .min(0, { error: "A posição não pode ser negativa." })
  .max(999, { error: "A posição vai até 999." });

export const promotionSchema = z
  .object({
    slot: z.enum(slotValues, { error: "Escolha o espaço." }),
    sponsored: z.boolean(),
    advertiser: z.string().trim().max(60, { error: "O nome leva até 60 caracteres." }),
    title: z
      .string()
      .trim()
      .min(3, { error: "Escreva um título com pelo menos 3 caracteres." })
      .max(90, { error: "O título leva até 90 caracteres." }),
    text: z.string().trim().max(200, { error: "O texto leva até 200 caracteres." }),
    cta: z.string().trim().max(30, { error: "O texto da ligação leva até 30 caracteres." }),
    url: link("Escreva o endereço para onde leva, começado por https://."),
    imageUrl: image,
    imageKey: z.string().trim().max(200),
    startsOn: day,
    endsOn: z.union([z.literal(""), day]),
    position,
  })
  .superRefine((value, context) => {
    if (value.sponsored && value.advertiser === "") {
      context.addIssue({
        code: "custom",
        path: ["advertiser"],
        message: "Diga quem patrocina: o nome aparece ao lado da palavra Patrocinado.",
      });
    }
    if (value.slot === "carousel" && !value.imageUrl) {
      context.addIssue({
        code: "custom",
        path: ["imageUrl"],
        message: "Um diapositivo do carrossel precisa de uma imagem.",
      });
    }
    if (value.endsOn !== "" && value.endsOn < value.startsOn) {
      context.addIssue({
        code: "custom",
        path: ["endsOn"],
        message: "O último dia não pode ser antes do primeiro.",
      });
    }
  });

export type PromotionValues = z.infer<typeof promotionSchema>;

export const sponsorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Escreva o nome do patrocinador." })
    .max(60, { error: "O nome leva até 60 caracteres." }),
  url: link("Escreva o endereço do site, começado por https://."),
  logoUrl: image,
  logoKey: z.string().trim().max(200),
  category: z.string().refine((value) => value === "" || categoryName(value) !== undefined, {
    error: "Escolha uma categoria da lista.",
  }),
  position,
});

/** The first problem of each field, as the form shows them. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}

export type PromotionStatus = "paused" | "scheduled" | "running" | "ended";

/** Where a promotion stands at an instant. */
export function promotionStatus(
  promotion: { active: boolean; startsAt: Date; endsAt: Date | null },
  now: Date,
): PromotionStatus {
  if (promotion.endsAt && promotion.endsAt <= now) {
    return "ended";
  }
  if (!promotion.active) {
    return "paused";
  }
  return promotion.startsAt > now ? "scheduled" : "running";
}

export const statusLabels: Record<PromotionStatus, string> = {
  paused: "Em pausa",
  scheduled: "Agendada",
  running: "No ar",
  ended: "Terminada",
};

/** "Patrocinado por Unitel", "Patrocinado", or nothing for one of Plura's own notices. */
export function sponsoredLabel(
  promotion: { sponsored: boolean; advertiser: string },
  t: Translate = translations("pt"),
): string {
  if (!promotion.sponsored) {
    return "";
  }
  return promotion.advertiser ? t`Patrocinado por ${promotion.advertiser}` : t("Patrocinado");
}

/** Picks one of a list. `roll` is a number from 0 up to, not including, 1. */
export function pickOne<T>(items: readonly T[], roll: number): T | undefined {
  return items[Math.min(items.length - 1, Math.floor(roll * items.length))];
}

/** Clicks for every hundred people who saw it: "4,2%". Nothing to say before anyone has. */
export function clickRate(views: number, clicks: number): string {
  if (views <= 0) {
    return "";
  }
  const rate = Math.min(100, (clicks / views) * 100);
  return `${rate.toLocaleString("pt-PT", { maximumFractionDigits: 1 })}%`;
}
