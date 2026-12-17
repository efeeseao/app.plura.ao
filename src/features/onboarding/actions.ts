"use server";

import { type OnboardingResult } from "@/features/onboarding/onboarding-success";
import { onboardingSchema } from "@/features/onboarding/schema";
import { ensureProfile } from "@/features/profile/queries";
import { type BadgeKey, foundingBadgeFor, isBadgeKey } from "@/lib/badges";
import { db, patientTransaction } from "@/lib/db";
import { requireUser } from "@/lib/session";

export type CompleteOnboardingState =
  { ok: true; result: OnboardingResult } | { ok: false; error: string };

/**
 * Saves the answers, gives the person their member number and the founding
 * badge that goes with it, and marks them as onboarded. Running it twice
 * changes nothing: the second call returns what the first one saved.
 */
export async function completeOnboarding(input: unknown): Promise<CompleteOnboardingState> {
  const user = await requireUser();

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Há respostas em falta. Reveja cada passo e tente outra vez." };
  }
  const answers = parsed.data;

  try {
    const saved = await db().$transaction(async (tx) => {
      const existing = await tx.onboarding.findUnique({ where: { userId: user.id } });
      if (existing) {
        return existing;
      }

      const created = await tx.onboarding.create({
        data: {
          userId: user.id,
          profiles: answers.profiles,
          objectives: answers.objectives,
          residence: answers.residence,
          province: answers.province,
          country: answers.country,
          originProvince: answers.originProvince,
          foundUsBy: answers.foundUsBy,
        },
      });

      const badge = foundingBadgeFor(created.memberNumber);
      if (badge) {
        await tx.userBadge.create({
          // Shown on the welcome screen that follows, so it counts as seen.
          data: { userId: user.id, badgeKey: badge, seenAt: new Date() },
        });
      }
      await tx.user.update({ where: { id: user.id }, data: { onboardedAt: new Date() } });
      return created;
    }, patientTransaction);

    // Everyone leaves onboarding with a public address: /@username.
    await ensureProfile(user);

    const held = await db().userBadge.findMany({
      where: { userId: user.id },
      orderBy: { awardedAt: "asc" },
    });
    const badges = held
      .map((badge) => (isBadgeKey(badge.badgeKey) ? badge.badgeKey : undefined))
      .filter((key): key is BadgeKey => key !== undefined);

    return {
      ok: true,
      result: {
        profileResponses: saved.profiles,
        objectiveResponses: saved.objectives,
        membershipNumber: saved.memberNumber,
        badges,
      },
    };
  } catch (error) {
    console.error("Could not save the onboarding answers", error);
    return { ok: false, error: "Não foi possível guardar. Tente outra vez daqui a pouco." };
  }
}
