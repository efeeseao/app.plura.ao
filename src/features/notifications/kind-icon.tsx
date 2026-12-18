import {
  ArrowUp01Icon,
  Award01Icon,
  Clock01Icon,
  Comment01Icon,
  Flag01Icon,
  Megaphone01Icon,
  Shield01Icon,
  StarIcon,
  Task01Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import type { NotificationKind } from "@/features/notifications/rules";
import { cn } from "@/lib/utils";

const looks: Record<NotificationKind, { icon: typeof Comment01Icon; tint: string }> = {
  comment: { icon: Comment01Icon, tint: "bg-sky-400/20" },
  reply: { icon: Comment01Icon, tint: "bg-sky-400/20" },
  vote: { icon: ArrowUp01Icon, tint: "bg-emerald-400/20" },
  credit: { icon: UserAdd01Icon, tint: "bg-violet-400/20" },
  team: { icon: Shield01Icon, tint: "bg-amber-400/20" },
  queue: { icon: Task01Icon, tint: "bg-amber-400/20" },
  report: { icon: Flag01Icon, tint: "bg-coral/20" },
  badge: { icon: Award01Icon, tint: "bg-lime/50" },
  announcement: { icon: Megaphone01Icon, tint: "bg-sky-400/20" },
  "project-reminder": { icon: Clock01Icon, tint: "bg-amber-400/20" },
  "rating-comment": { icon: StarIcon, tint: "bg-yellow-400/25" },
};

/** The round mark beside a notification, by what it is about. */
export function KindIcon({ kind, className }: { kind: NotificationKind; className?: string }) {
  const { icon, tint } = looks[kind];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full",
        tint,
        className,
      )}
    >
      <HugeiconsIcon icon={icon} className="size-4" />
    </span>
  );
}
