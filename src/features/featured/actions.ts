"use server";

import { refresh } from "next/cache";

import { accountIsHidden, HIDDEN_ACCOUNT_REFUSAL } from "@/features/admin/sanctions";
import { limitReached } from "@/features/auth/limiter";
import { featureRequestSchema, requestRefusal } from "@/features/featured/rules";
import { featureRequested } from "@/features/notifications/events";
import { db } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/session";

export interface FeatureRequestState {
  errors?: Record<string, string>;
  error?: string;
  done?: boolean;
}

const FAILED = "Não foi possível enviar o pedido. Tente outra vez.";

/** The owner of a published project asks for it to be featured for a period. */
export async function requestFeature(input: unknown): Promise<FeatureRequestState> {
  const user = await requireOnboardedUser();
  const parsed = featureRequestSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[0])] ??= issue.message;
    }
    return { errors };
  }
  const { projectId, days, note } = parsed.data;
  try {
    const project = await db().project.findFirst({
      where: { id: projectId, ownerId: user.id },
      select: {
        id: true,
        name: true,
        status: true,
        features: { select: { status: true, startsAt: true, endsAt: true } },
      },
    });
    if (!project) {
      return { error: "Este projecto não é seu." };
    }
    const refusal = requestRefusal(project, project.features, new Date());
    if (refusal) {
      return { error: refusal };
    }
    if (await accountIsHidden(user.id)) {
      return { error: HIDDEN_ACCOUNT_REFUSAL };
    }
    const limited = await limitReached("feature-request", user.email);
    if (limited) {
      return { error: limited };
    }
    await db().feature.create({ data: { projectId, days, note } });
    await featureRequested(project, user.id);
    refresh();
    return { done: true };
  } catch (error) {
    console.error("Could not request a feature", error);
    return { error: FAILED };
  }
}

/** The owner takes back a request the team has not decided yet. */
export async function cancelFeatureRequest(form: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = form.get("id");
  if (typeof id !== "string") {
    return;
  }
  await db().feature.updateMany({
    where: { id, status: "requested", project: { ownerId: user.id } },
    data: { status: "cancelled", decidedAt: new Date() },
  });
  refresh();
}
