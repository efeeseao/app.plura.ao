"use server";

import { clientIp } from "@/features/auth/limiter";
import { waitlistSchema } from "@/features/launch/schema";
import { db } from "@/lib/db";
import { consume } from "@/lib/rate-limit";

export interface WaitlistState {
  error?: string;
  done?: boolean;
}

/**
 * Puts an address on the waiting list. The answer is the same whether the
 * address was already there or not, so the form cannot be used to find out
 * who signed up.
 */
export async function joinWaitlist(_: WaitlistState, form: FormData): Promise<WaitlistState> {
  const parsed = waitlistSchema.safeParse({ email: form.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Escreva um endereço de email válido." };
  }
  try {
    const ip = await clientIp();
    const limits = await Promise.all([
      // Without a trusted address for the visitor, one shared counter still stops a flood.
      consume(`waitlist:ip:${ip ?? "unknown"}`, { window: 3600, max: ip ? 10 : 300 }),
      consume(`waitlist:email:${parsed.data.email}`, { window: 3600, max: 5 }),
    ]);
    if (limits.some((limit) => !limit.allowed)) {
      return { error: "Demasiados pedidos. Tente outra vez daqui a pouco." };
    }
    await db().waitlistEntry.upsert({
      where: { email: parsed.data.email },
      create: { email: parsed.data.email },
      update: {},
    });
    return { done: true };
  } catch (error) {
    console.error("Could not add to the waiting list", error);
    return { error: "Não foi possível guardar o seu email. Tente outra vez." };
  }
}
