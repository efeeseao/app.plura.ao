import { z } from "zod";

export const reportTargets = ["project", "profile"] as const;
export type ReportTarget = (typeof reportTargets)[number];

/** Why something is reported. Some reasons only make sense for a project. */
export const reportReasonOptions = [
  { value: "spam", label: "Spam ou publicidade", targets: ["project", "profile"] },
  { value: "offensive", label: "Conteúdo ofensivo", targets: ["project", "profile"] },
  { value: "misleading", label: "Enganoso ou falso", targets: ["project", "profile"] },
  { value: "no-tie", label: "Sem ligação a Angola", targets: ["project"] },
  { value: "broken-link", label: "Link partido", targets: ["project"] },
  { value: "impersonation", label: "Faz-se passar por outra pessoa", targets: ["profile"] },
  { value: "other", label: "Outro motivo", targets: ["project", "profile"] },
] as const satisfies readonly { value: string; label: string; targets: readonly ReportTarget[] }[];

export const NOTE_MAX = 300;

export function reasonsFor(target: ReportTarget) {
  return reportReasonOptions.filter((option) =>
    (option.targets as readonly ReportTarget[]).includes(target),
  );
}

export function reasonLabel(value: string): string {
  return reportReasonOptions.find((option) => option.value === value)?.label ?? value;
}

export const reportSchema = z
  .object({
    targetType: z.enum(reportTargets),
    targetId: z.string().min(1).max(64),
    reason: z.string(),
    note: z
      .string()
      .trim()
      .max(NOTE_MAX, `Use no máximo ${NOTE_MAX} caracteres.`)
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
  })
  .superRefine((value, context) => {
    if (!reasonsFor(value.targetType).some((option) => option.value === value.reason)) {
      context.addIssue({ code: "custom", path: ["reason"], message: "Escolha o motivo." });
    }
    // "Other" says nothing by itself: the team needs to know what is wrong.
    if (value.reason === "other" && !value.note) {
      context.addIssue({ code: "custom", path: ["note"], message: "Explique o que se passa." });
    }
  });

/**
 * Why a person may not report a target, or nothing when they may. `ownerIds`
 * are the people the target belongs to: nobody reports what is theirs.
 */
export function reportRefusal(
  reporterId: string,
  target: { visible: boolean; ownerIds: string[] } | null,
): string | undefined {
  if (!target?.visible) {
    return "Isto já não está disponível.";
  }
  if (target.ownerIds.includes(reporterId)) {
    return "Não pode denunciar o que é seu.";
  }
  return undefined;
}
