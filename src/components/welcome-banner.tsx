"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useSyncExternalStore } from "react";

import { LogoMark } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { useTranslations } from "@/features/i18n/use-translations";

const KEY = "plura-welcome-closed";
const listeners = new Set<() => void>();
let closedNow = false;

function isClosed(): boolean {
  if (closedNow) {
    return true;
  }
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function WelcomeBanner() {
  const t = useTranslations();
  const closed = useSyncExternalStore(subscribe, isClosed, () => false);
  if (closed) {
    return null;
  }
  return (
    <aside
      aria-label={t("Boas-vindas")}
      className="flex items-center gap-4 rounded-2xl border border-lime bg-lime/25 p-4 sm:px-5"
    >
      <LogoMark className="hidden size-10 shrink-0 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="font-heading font-bold">{t("Boas-vindas à Plura!")}</p>
        <p className="text-pretty text-foreground">
          {t(
            "O lugar para publicar e descobrir produtos digitais feitos em Angola e pela diáspora.",
          )}{" "}
          <Link
            href="/projectos"
            className="font-medium text-foreground underline underline-offset-4"
          >
            {t("Explorar projectos")}
          </Link>
        </p>
      </div>
      <button
        type="button"
        aria-label={t("Fechar as boas-vindas")}
        className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-background outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => {
          closedNow = true;
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          for (const listener of listeners) {
            listener();
          }
        }}
      >
        <HugeiconsIcon icon={Cancel01Icon} className="size-4" aria-hidden="true" />
      </button>
    </aside>
  );
}
