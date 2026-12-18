import { z } from "zod";

export const starOptions = [1, 2, 3, 4, 5] as const;
export type Stars = (typeof starOptions)[number];
export const MAX_RATING_COMMENT_LENGTH = 2000;

export const ratingSchema = z.object({
  projectId: z.string().min(1).max(40),
  stars: z.literal(starOptions).nullable(),
  comment: z.string().trim().max(MAX_RATING_COMMENT_LENGTH).optional(),
});

export interface RatingSummary {
  average: number | null;
  count: number;
}

export const emptyRating: RatingSummary = { average: null, count: 0 };

export const ratingCommentsAnchor = "comentarios-avaliacoes";

export function ratingRefusal(
  project: { status: string; ownerId: string; credits: { userId: string }[] } | null,
  userId: string,
): string | undefined {
  if (project?.status !== "published") {
    return "Este projecto não está publicado.";
  }
  if (project.ownerId === userId || project.credits.some((credit) => credit.userId === userId)) {
    return "Não pode avaliar um projecto seu.";
  }
  return undefined;
}
