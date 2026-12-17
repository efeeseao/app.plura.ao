"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { markCelebrated } from "@/features/project-badges/actions";
import type { PendingCelebration } from "@/features/project-badges/queries";

// The view brings the plaque and the confetti. Almost no visit has a badge to
// celebrate, so it is fetched only when one does.
const ProjectBadgeCelebrationView = dynamic(
  () =>
    import("@/features/project-badges/project-badge-celebration-view").then(
      (module) => module.ProjectBadgeCelebrationView,
    ),
  { ssr: false },
);

/**
 * Celebrates, one after the other, the badges a person's projects earned
 * since their last visit. Closing one records it as seen and shows the next.
 */
export function Celebrations({ items }: { items: PendingCelebration[] }) {
  // The ones closed in this visit. The list from the server may still carry them for a moment.
  const [seen, setSeen] = useState<string[]>([]);
  const waiting = items.filter((item) => !seen.includes(item.id));
  const current = waiting[0];
  if (!current) {
    return null;
  }
  const total = seen.length + waiting.length;
  return (
    <ProjectBadgeCelebrationView
      key={current.id}
      award={current.award}
      open
      projectHref={current.href}
      position={total > 1 ? { index: seen.length + 1, total } : undefined}
      onClose={() => {
        setSeen((ids) => [...ids, current.id]);
        void markCelebrated(current.id);
      }}
    />
  );
}
