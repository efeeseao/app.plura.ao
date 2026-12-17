import { z } from "zod";

import { NOTE_MAX, reasonsFor, reportTargets } from "@/features/reports/reasons";

export {
  NOTE_MAX,
  reasonLabel,
  reasonsFor,
  reportReasonOptions,
  type ReportTarget,
  reportTargets,
} from "@/features/reports/reasons";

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
