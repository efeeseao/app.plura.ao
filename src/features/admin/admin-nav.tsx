"use client";

import { usePathname } from "next/navigation";

import { Link } from "@/components/link";
import { cn } from "@/lib/utils";

interface AdminNavProps {
  items: { href: string; label: string; count?: number }[];
}

/** The sections of the administration area, with what is waiting in each. */
export function AdminNav({ items }: AdminNavProps) {
  const pathname = usePathname();
  return (
    <nav aria-label="Administração">
      <ul className="flex flex-wrap gap-1 lg:flex-col">
        {items.map((item) => {
          const current =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  current
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
                {item.count ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-xs font-semibold tabular-nums",
                      current ? "bg-lime text-navy" : "bg-coral/20 text-foreground",
                    )}
                  >
                    {item.count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
