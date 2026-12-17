import { z } from "zod";

import { materialFields } from "@/features/projects/schema";

export type MaterialField = (typeof materialFields)[number];

/** The fields that define a published project, as they are stored. */
export type MaterialValues = {
  [Field in MaterialField]: Field extends "secondaryCategories"
    ? string[]
    : Field extends "name" | "tagline" | "description"
      ? string
      : string | null;
};
export type Changes = Partial<MaterialValues>;

const text = z.string().max(2000).nullable();
/** What a stored proposal may hold: only material fields, in their stored shape. */
export const changesSchema = z
  .object({
    name: z.string().max(200),
    tagline: z.string().max(500),
    description: z.string().max(20_000),
    mainCategory: text,
    secondaryCategories: z.array(z.string().max(100)).max(20),
    mainUrl: text,
    storeUrl: text,
    sourceUrl: text,
    demoUrl: text,
    docsUrl: text,
    otherUrl: text,
    videoUrl: text,
  })
  .partial()
  .strict();

/** A stored proposal, read back. Anything unexpected counts as no changes. */
export function readChanges(stored: unknown): Changes {
  return changesSchema.safeParse(stored).data ?? {};
}

const same = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((item, index) => item === b[index])
    : (a ?? null) === (b ?? null);

/** The material fields whose proposed value differs from the published one. */
export function diffMaterial(published: MaterialValues, proposed: MaterialValues): Changes {
  const changes: Record<string, unknown> = {};
  for (const field of materialFields) {
    if (!same(published[field], proposed[field])) {
      changes[field] = proposed[field];
    }
  }
  return changes;
}

export function hasChanges(changes: Changes): boolean {
  return Object.keys(changes).length > 0;
}

export const fieldLabels: Record<MaterialField, string> = {
  name: "Nome",
  tagline: "Descrição curta",
  description: "Descrição",
  mainCategory: "Categoria principal",
  secondaryCategories: "Outras categorias",
  mainUrl: "Link principal",
  storeUrl: "Loja de aplicações",
  sourceUrl: "Código-fonte",
  demoUrl: "Demonstração",
  docsUrl: "Documentação",
  otherUrl: "Outro link",
  videoUrl: "Vídeo",
};

/** "Nome, Descrição curta": which fields a proposal touches, for the record. */
export function changedLabels(changes: Changes): string {
  return materialFields
    .filter((field) => field in changes)
    .map((field) => fieldLabels[field])
    .join(", ");
}

export const revisionStatuses = ["draft", "pending", "rejected"] as const;
export type RevisionStatus = (typeof revisionStatuses)[number];

/** Whether the owner can still change, send or discard the proposal. */
export function isEditable(status: string): boolean {
  return status === "draft" || status === "rejected";
}
