"use client";

import { usePathname } from "next/navigation";

import { Link } from "@/components/link";
import { cn } from "@/lib/utils";

const sections = [
  { href: "/definicoes/perfil", label: "Perfil" },
  { href: "/definicoes/preferencias", label: "Preferências" },
  { href: "/definicoes/seguranca", label: "Segurança" },
  { href: "/definicoes/conta", label: "Conta" },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Definições" className="-mx-1 overflow-x-auto">
      <ul className="flex gap-1 px-1 pb-1">
        {sections.map((section) => {
          const current = pathname === section.href;
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "block rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  current
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
