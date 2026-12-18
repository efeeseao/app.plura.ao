"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useTranslations } from "@/features/i18n/use-translations";
import { countdownParts } from "@/features/launch/rules";

const units = [
  { key: "days", one: "dia", many: "dias" },
  { key: "hours", one: "hora", many: "horas" },
  { key: "minutes", one: "minuto", many: "minutos" },
  { key: "seconds", one: "segundo", many: "segundos" },
] as const;

/**
 * Counts down to the opening. The clock is the visitor's, so the numbers
 * appear once the page is alive; when they reach zero the site is asked for
 * again, and by then it is open.
 */
export function Countdown({ until, label }: { until: string; label: string }) {
  const t = useTranslations();

  const router = useRouter();
  const target = new Date(until).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const left = now === null ? null : target - now;
  const over = left !== null && left <= 0;
  useEffect(() => {
    if (!over) {
      return;
    }
    // A moment's grace for clocks that run slightly ahead of the server's.
    const timer = window.setTimeout(() => {
      router.replace("/");
      router.refresh();
    }, 1500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [over, router]);

  const parts = left === null ? null : countdownParts(left);
  return (
    <div data-countdown>
      {/* Read out as one sentence, and only when it is asked for: not every second. */}
      <p className="sr-only">
        {t("Abre a ")}
        {label}
        {t(", hora de Luanda.")}
      </p>
      <ol aria-hidden="true" className="grid grid-cols-4 gap-2 sm:gap-3">
        {units.map((unit) => {
          const value = parts?.[unit.key];
          return (
            <li
              key={unit.key}
              className="flex flex-col items-center rounded-2xl border bg-card px-2 py-4 sm:py-5"
            >
              <span className="font-heading text-3xl font-extrabold tabular-nums sm:text-5xl">
                {value === undefined ? "··" : String(value).padStart(2, "0")}
              </span>
              <span className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {value === 1 ? unit.one : unit.many}
              </span>
            </li>
          );
        })}
      </ol>
      {over && <p className="mt-3 text-sm font-medium">{t("A abrir…")}</p>}
    </div>
  );
}
