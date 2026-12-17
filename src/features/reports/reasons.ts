// What the report dialog needs in the browser, kept apart from the validation in rules.ts.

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
