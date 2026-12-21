"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { VoteButton } from "@/components/vote-button/vote-button";
import { supportAnnouncement } from "@/features/announcements/actions";
import { formatLocale } from "@/features/i18n/locale";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";

interface SupportButtonProps {
  announcementId: string;
  title: string;
  count: number;
  supported: boolean;
  own: boolean;
  open: boolean;
}

export function SupportButton({
  announcementId,
  title,
  count,
  supported,
  own,
  open,
}: SupportButtonProps) {
  const t = useTranslations();
  const locale = formatLocale(useLocale());
  const router = useRouter();
  const [state, setState] = useState({ count, supported });
  const [pending, startTransition] = useTransition();

  if (!open) {
    const total = count.toLocaleString(locale);
    const label = count === 1 ? t("1 apoio") : t`${total} apoios`;
    return (
      <p
        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-muted px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground tabular-nums"
        title={t`${label} no fecho`}
      >
        {label}
      </p>
    );
  }

  return (
    <VoteButton
      title={title}
      count={state.count}
      active={state.supported}
      unavailable={own ? t("Não pode apoiar um anúncio do seu projecto") : undefined}
      pending={pending}
      onClick={() => {
        const before = state;
        const next = !before.supported;
        setState({ supported: next, count: Math.max(0, before.count + (next ? 1 : -1)) });
        startTransition(async () => {
          const result = await supportAnnouncement({ announcementId, supported: next });
          if (result.ok) {
            setState({ supported: result.supported, count: result.count });
          } else {
            setState(before);
            if ("goTo" in result) {
              router.push(result.goTo);
            } else {
              toast.error(t(result.error));
            }
          }
        });
      }}
    />
  );
}
