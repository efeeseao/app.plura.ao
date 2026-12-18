import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import type { RatingSummary } from "@/features/ratings/rules";
import { starOptions } from "@/features/ratings/rules";
import { cn } from "@/lib/utils";

const averageFormat = new Intl.NumberFormat("pt-PT", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function RatingStars({ value }: { value: number }) {
  return (
    <span className="inline-flex shrink-0 gap-0.5" aria-hidden="true">
      {starOptions.map((star) => (
        <span key={star} className="relative block size-4">
          <HugeiconsIcon icon={StarIcon} className="size-4 text-muted-foreground" />
          {value > star - 1 && (
            <span
              className="absolute inset-y-0 left-0 overflow-hidden"
              style={{ width: `${Math.min(1, value - star + 1) * 100}%` }}
            >
              <HugeiconsIcon
                icon={StarIcon}
                className="size-4 max-w-none text-yellow-500 dark:text-yellow-400 [&_path]:fill-yellow-400"
              />
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

export function RatingSummaryText({
  average,
  count,
  compact = false,
  className,
}: RatingSummary & { compact?: boolean; className?: string }) {
  if (average === null && !compact) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>Ainda não há avaliações.</p>
    );
  }
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm",
        compact && "mt-2",
        className,
      )}
    >
      <RatingStars value={average ?? 0} />
      {average !== null && (
        <span className="font-semibold">{averageFormat.format(average)} de 5</span>
      )}
      <span className="text-muted-foreground">
        {count.toLocaleString("pt-PT")} {count === 1 ? "avaliação" : "avaliações"}
      </span>
    </p>
  );
}
