"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { needsReview } from "@/features/admin/rules";
import { HIDDEN_ACCOUNT_REFUSAL } from "@/features/admin/sanctions";
import { announcementReviewIsOn } from "@/features/admin/settings";
import { announcementSchema, announceRefusal } from "@/features/announcements/rules";
import {
  applySupport,
  isUniqueViolation,
  publication,
  type SupportResult,
} from "@/features/announcements/store";
import { UNKNOWN_ERROR } from "@/features/auth/errors";
import { limitReached } from "@/features/auth/limiter";
import { announcementPublished, announcementQueued } from "@/features/notifications/events";
import { weekOf } from "@/features/ranking/week";
import { db } from "@/lib/db";
import { getCurrentUser, requireOnboardedUser } from "@/lib/session";

export interface AnnounceState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Waiting for the team, or public already. */
  outcome?: "pending" | "published";
}

const THIS_WEEK =
  "Este projecto já anunciou esta semana. Pode voltar a anunciar a partir de segunda-feira.";

/**
 * Announces something about a published project. It waits for the team,
 * unless announcement review is off or the owner is trusted.
 */
export async function submitAnnouncement(input: unknown): Promise<AnnounceState> {
  const user = await requireOnboardedUser();
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] ??= issue.message;
    }
    return { fieldErrors };
  }
  const { projectId, kind, title, body } = parsed.data;
  const now = new Date();
  try {
    // Only the person responsible for the page speaks for the project.
    const project = await db().project.findFirst({
      where: { id: projectId, ownerId: user.id },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        availability: true,
        ownerId: true,
        announcements: { select: { kind: true, status: true, weekKey: true } },
      },
    });
    if (!project) {
      return { error: "Este projecto não existe ou não é seu." };
    }
    const refusal = announceRefusal(project, kind, project.announcements, weekOf(now).key);
    if (refusal) {
      return { error: refusal };
    }
    const limited = await limitReached("announcement-submit", user.email);
    if (limited) {
      return { error: limited };
    }
    const [reviewOn, owner] = await Promise.all([
      announcementReviewIsOn(),
      db().user.findUnique({ where: { id: user.id }, select: { trusted: true, hiddenAt: true } }),
    ]);
    if (owner?.hiddenAt) {
      return { error: HIDDEN_ACCOUNT_REFUSAL };
    }
    const waits = needsReview(reviewOn, owner?.trusted ?? false);
    await db().announcement.create({
      data: {
        projectId,
        kind,
        title,
        body,
        submittedAt: now,
        ...(waits ? { status: "in-review" } : publication(now)),
      },
    });
    if (waits) {
      await announcementQueued(project, user.id);
    } else {
      await announcementPublished({ title, project });
    }
    refresh();
    return { outcome: waits ? "pending" : "published" };
  } catch (error) {
    // Two sends at once: the database keeps one announcement a week.
    if (isUniqueViolation(error)) {
      return { error: THIS_WEEK };
    }
    console.error("Could not submit the announcement", error);
    return { error: UNKNOWN_ERROR };
  }
}

/** Takes back an announcement that is not public: one in review, or one the team did not accept. */
export async function withdrawAnnouncement(form: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = z.string().min(1).max(64).safeParse(form.get("id")).data;
  if (!id) {
    return;
  }
  await db().announcement.deleteMany({
    where: { id, status: { in: ["in-review", "rejected"] }, project: { ownerId: user.id } },
  });
  refresh();
}

const supportSchema = z.object({
  announcementId: z.string().min(1).max(64),
  supported: z.boolean(),
});

export type SupportActionResult = SupportResult | { ok: false; goTo: string };

/** Supports an announcement, or takes the support back. */
export async function supportAnnouncement(input: unknown): Promise<SupportActionResult> {
  const parsed = supportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Não foi possível registar o apoio." };
  }
  const user = await getCurrentUser();
  if (!user?.onboarded) {
    return { ok: false, goTo: user ? "/boas-vindas" : "/entrar" };
  }
  const limited = await limitReached("announcement-support", user.email);
  if (limited) {
    return { ok: false, error: limited };
  }
  try {
    const result = await applySupport(user.id, parsed.data.announcementId, parsed.data.supported);
    if (result.ok) {
      refresh();
    }
    return result;
  } catch (error) {
    console.error("Could not record the support", error);
    return { ok: false, error: "Não foi possível registar o apoio. Tente outra vez." };
  }
}
