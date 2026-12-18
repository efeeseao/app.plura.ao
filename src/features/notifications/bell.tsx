"use client";

import { Notification01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTransition } from "react";

import { Link } from "@/components/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslations } from "@/features/i18n/use-translations";
import { markAllRead, openNotification } from "@/features/notifications/actions";
import { KindIcon } from "@/features/notifications/kind-icon";
import type { NotificationView } from "@/features/notifications/queries";
import { bellBadge, bellLabel } from "@/features/notifications/rules";
import { cn } from "@/lib/utils";

interface BellProps {
  unread: number;
  latest: NotificationView[];
}

/** The bell in the header: how many notifications are unread, and the latest ones. */
export function Bell({ unread, latest }: BellProps) {
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const badge = bellBadge(unread);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={unread > 1 ? t`Notificações, ${unread} por ler` : t(bellLabel(unread))}
        className="relative flex size-9 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <HugeiconsIcon icon={Notification01Icon} className="size-5" aria-hidden="true" />
        {badge && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-coral px-1 text-[0.7rem] leading-none font-bold text-navy tabular-nums"
          >
            {badge}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <DropdownMenuLabel className="flex items-center justify-between gap-3">
          <span className="font-heading text-base font-semibold text-foreground">
            {t("Notificações")}
          </span>
          {unread > 0 && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  await markAllRead();
                });
              }}
              className="rounded-sm text-xs font-medium underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t("Marcar todas como lidas")}
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {latest.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {t("Ainda não tem notificações.")}
          </p>
        ) : (
          latest.map((item) => (
            <DropdownMenuItem
              key={item.id}
              className="items-start gap-2.5 py-2"
              onSelect={() => {
                startTransition(async () => {
                  await openNotification(item.id);
                });
              }}
            >
              <KindIcon kind={item.kind} />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm text-pretty", item.unread && "font-semibold")}>
                  {item.text}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {item.when}
                  {item.unread && <span className="sr-only">{t(", por ler")}</span>}
                </span>
              </span>
              {item.unread && (
                <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-coral" />
              )}
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/notificacoes" className="justify-center font-medium">
            {t("Ver todas")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
