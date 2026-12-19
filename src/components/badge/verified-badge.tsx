"use client";

import { useTranslations } from "@/features/i18n/use-translations";
import { profileVerification } from "@/lib/badges";
import { cn } from "@/lib/utils";

export function VerifiedBadge({ className }: { className?: string }) {
  const t = useTranslations();
  const label = t(profileVerification.name);

  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={label}
      className={cn("inline-block size-5 shrink-0 text-blue-600 dark:text-blue-500", className)}
    >
      <title>{label}</title>
      <path
        fill="currentColor"
        d="M12 1.5 14.9 4l3.8-.15.96 3.68 3 2.34-1.28 3.6.52 3.77-3.45 1.59-1.75 3.37-3.69-.92L9.3 22.2l-1.75-3.37-3.45-1.59.52-3.77-1.28-3.6 3-2.34.96-3.68L11.1 4Z"
      />
      <path
        d="m8.6 12.2 2.3 2.3 4.5-4.7"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
