"use server";

import { refresh } from "next/cache";

import { limitReached } from "@/features/auth/limiter";
import { ratingSchema } from "@/features/ratings/rules";
import { applyRating } from "@/features/ratings/store";
import { getCurrentUser } from "@/lib/session";

export async function setRating(input: unknown) {
  const parsed = ratingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Escolha entre 1 e 5 estrelas e escreva até 2 000 caracteres.",
    } as const;
  }

  const viewer = await getCurrentUser();
  if (!viewer?.onboarded) {
    return { ok: false, goTo: viewer ? "/boas-vindas" : "/entrar" } as const;
  }

  try {
    const limited = await limitReached("project-rating", viewer.email);
    if (limited) {
      return { ok: false, error: limited } as const;
    }
    const { projectId, stars, comment } = parsed.data;
    const result = await applyRating(viewer.id, projectId, stars, comment);
    if (result.ok) {
      refresh();
    }
    return result;
  } catch (error) {
    console.error("Could not save the project rating", error);
    return { ok: false, error: "Não foi possível guardar a avaliação. Tente outra vez." } as const;
  }
}
