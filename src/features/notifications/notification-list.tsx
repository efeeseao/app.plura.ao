"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { markAllRead, openNotification } from "@/features/notifications/actions";
import { KindIcon } from "@/features/notifications/kind-icon";
import type { NotificationView } from "@/features/notifications/queries";
import { cn } from "@/lib/utils";

interface NotificationListProps {
  unread: number;
  items: NotificationView[];
}

/** Every notification, newest first. Opening one marks it as read and goes to what it speaks of. */
export function NotificationList({ unread, items }: NotificationListProps) {
  const [pending, startTransition] = useTransition();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-muted-foreground">
          {unread === 0
            ? "Está tudo lido."
            : unread === 1
              ? "1 notificação por ler."
              : `${unread} notificações por ler.`}
        </p>
        {unread > 0 && (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                await markAllRead();
              });
            }}
          >
            Marcar todas como lidas
          </Button>
        )}
      </div>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  await openNotification(item.id);
                });
              }}
              className={cn(
                "flex w-full items-start gap-3 px-4 py-3.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                item.unread && "bg-lime/10",
              )}
            >
              <KindIcon kind={item.kind} className="size-9" />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-pretty", item.unread && "font-semibold")}>
                  {item.text}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {item.when}
                  {item.unread && <span className="sr-only">, por ler</span>}
                </span>
              </span>
              {item.unread && (
                <span aria-hidden="true" className="mt-2 size-2.5 shrink-0 rounded-full bg-coral" />
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
