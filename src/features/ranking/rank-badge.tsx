import type { Locale } from "@/features/i18n/locale";
import { translations } from "@/features/i18n/server";
import { placeLabel } from "@/features/ranking/rules";
import { cn } from "@/lib/utils";

const medalColors: Record<number, string> = {
  1: "bg-amber-400/30",
  2: "bg-slate-400/25",
  3: "bg-orange-400/25",
};

export function RankBadge({ rank, locale }: { rank: number; locale: Locale }) {
  const t = translations(locale);
  return (
    <span
      className={cn(
        "flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-1 text-xs font-bold tabular-nums",
        medalColors[rank] ?? "bg-muted",
      )}
    >
      <span className="sr-only">{t("Lugar ")}</span>
      {placeLabel(rank, locale)}
    </span>
  );
}
