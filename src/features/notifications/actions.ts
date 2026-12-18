"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { safeHref } from "@/features/notifications/rules";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/** Marks a notification as read and goes to what it speaks of. Only its owner can. */
export async function openNotification(id: string): Promise<never> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/entrar");
  }
  const notification =
    typeof id === "string" && id.length <= 64
      ? await db().notification.findFirst({
          where: { id, userId: user.id },
          select: { href: true, kind: true, readAt: true },
        })
      : null;
  if (!notification) {
    redirect("/notificacoes");
  }
  if (!notification.readAt) {
    await db().notification.updateMany({
      where: { id, userId: user.id },
      data: { readAt: new Date() },
    });
  }
  // Team badge notices point to the recipient's profile. Older notices stored its username.
  if (
    notification.kind === "team" &&
    (notification.href === "/definicoes/perfil" || /^\/@[a-z0-9_]+$/i.test(notification.href))
  ) {
    const profile = await db().profile.findUnique({
      where: { userId: user.id },
      select: { username: true },
    });
    redirect(profile ? `/@${profile.username}` : "/definicoes/perfil");
  }
  redirect(safeHref(notification.href));
}

/** Marks everything as read. */
export async function markAllRead(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    return;
  }
  await db().notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  refresh();
}
