"use client";

import {
  ChartLineData01Icon,
  Clock01Icon,
  Comment01Icon,
  DashboardSquare01Icon,
  File01Icon,
  Flag02Icon,
  Folder01Icon,
  Logout01Icon,
  Megaphone01Icon,
  PromotionIcon,
  StarIcon,
  Task01Icon,
  Ticket01Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { usePathname } from "next/navigation";

import { Avatar } from "@/components/avatar";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

const icons = {
  "/admin": DashboardSquare01Icon,
  "/admin/numeros": ChartLineData01Icon,
  "/admin/revisao": Task01Icon,
  "/admin/anuncios": Megaphone01Icon,
  "/admin/denuncias": Flag02Icon,
  "/admin/comentarios": Comment01Icon,
  "/admin/projectos": Folder01Icon,
  "/admin/utilizadores": UserMultipleIcon,
  "/admin/destaques": StarIcon,
  "/admin/publicidade": PromotionIcon,
  "/admin/convites": Ticket01Icon,
  "/admin/lista-de-espera": Clock01Icon,
  "/admin/registo": File01Icon,
};

interface AdminNavProps {
  groups: {
    title: string;
    items: { href: keyof typeof icons; label: string; count?: number }[];
  }[];
  user: { name: string; image: string | null; role: string };
}

export function AdminNav({ groups, user }: AdminNavProps) {
  const pathname = usePathname();

  return (
    <>
      <nav aria-label="Administração" className="grid gap-2 admin-sidebar:gap-3">
        {groups.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <p className="hidden px-2 pb-1 text-xs font-medium text-muted-foreground admin-sidebar:block">
              {group.title}
            </p>
            <ul className="grid gap-0.5 admin-rail-short:grid-cols-2">
              {group.items.map((item) => {
                const current =
                  pathname === item.href ||
                  (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      title={item.label}
                      className={cn(
                        "relative flex min-h-8 items-center justify-center rounded-md text-sm leading-5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring admin-rail-short:min-h-7 admin-sidebar:justify-start admin-sidebar:gap-2.5 admin-sidebar:px-2 admin-sidebar:py-1.5",
                        current
                          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <HugeiconsIcon
                        icon={icons[item.href]}
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                      <span className="sr-only admin-sidebar:not-sr-only admin-sidebar:flex-1">
                        {item.label}
                      </span>
                      {!!item.count && (
                        <span className="absolute top-0 right-0 rounded-md bg-background px-0.5 text-[0.625rem] leading-3 font-semibold tabular-nums admin-sidebar:static admin-sidebar:px-1.5 admin-sidebar:text-xs">
                          {item.count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
      <div className="mt-auto flex flex-col items-center gap-2 border-t pt-2 admin-rail-short:flex-row admin-rail-short:justify-between admin-sidebar:flex-row admin-sidebar:pt-3">
        <Link
          href="/definicoes/perfil"
          title={user.name}
          className="flex min-w-0 items-center gap-2 rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sidebar-ring admin-sidebar:flex-1"
        >
          <Avatar
            name={user.name}
            image={user.image}
            size={32}
            className="size-8 text-sm admin-rail-short:size-7"
          />
          <div className="sr-only min-w-0 admin-sidebar:not-sr-only">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.role}</p>
          </div>
        </Link>
        <form action={signOut}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            title="Sair"
            className="px-1.5 admin-sidebar:px-2.5"
          >
            <HugeiconsIcon icon={Logout01Icon} aria-hidden="true" />
            <span className="sr-only admin-sidebar:not-sr-only">Sair</span>
          </Button>
        </form>
      </div>
    </>
  );
}
