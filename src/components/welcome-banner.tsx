"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useSyncExternalStore } from "react";

import { LogoMark } from "@/components/brand/logo";
import { Link } from "@/components/link";

const KEY = "plura-welcome-closed";
const listeners = new Set<() => void>();
// Closed during this visit, for when the browser will not store it.
let closedNow = false;

function isClosed(): boolean {
  if (closedNow) {
    return true;
  }
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    // Storage can be blocked: the banner then simply stays.
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Says what Plura is to someone arriving. Closing it is remembered on this device. */
export function WelcomeBanner() {
  const closed = useSyncExternalStore(subscribe, isClosed, () => false);
  if (closed) {
    return null;
  }
  return (
    <aside
      aria-label="Boas-vindas"
      className="flex items-center gap-4 rounded-2xl border border-lime bg-lime/25 p-4 sm:px-5"
    >
      <LogoMark className="hidden size-10 shrink-0 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="font-heading font-bold">Boas-vindas à Plura!</p>
        <p className="text-pretty text-foreground">
          O lugar para publicar e descobrir produtos digitais feitos em Angola e pela diáspora.{" "}
          <Link
            href="/projectos"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Explorar projectos
          </Link>
        </p>
      </div>
      <button
        type="button"
        aria-label="Fechar as boas-vindas"
        className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-background outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => {
          closedNow = true;
          try {
            localStorage.setItem(KEY, "1");
          } catch {
            // Nothing to remember it with: it closes when the page is left.
          }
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
