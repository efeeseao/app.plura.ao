// What the comment box needs in the browser, kept apart from the validation in rules.ts.

export const MAX_COMMENT_LENGTH = 2000;

export const reportReasons = [
  { value: "spam", label: "Spam ou publicidade" },
  { value: "abuse", label: "Insulto, assédio ou discurso de ódio" },
  { value: "off-topic", label: "Nada a ver com o projecto" },
  { value: "other", label: "Outro motivo" },
] as const;
