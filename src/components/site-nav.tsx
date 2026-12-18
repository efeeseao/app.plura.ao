"use client";

import { Menu01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslations } from "@/features/i18n/use-translations";

/** The ways around the site, in the order the header shows them. */
export const siteNav = [
  { href: "/projectos", label: "Explorar" },
  { href: "/ranking", label: "Ranking" },
  { href: "/anuncios", label: "Anúncios" },
  { href: "/projectos/categorias", label: "Categorias" },
  { href: "/mapa", label: "Mapa" },
] as const;

const linkClass =
  "rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

/** The links in a row, for a screen wide enough to hold them beside the search and the account. */
export function SiteNav() {
  const t = useTranslations();

  return (
    <nav aria-label={t("Principal")} className="hidden lg:block">
      <ul className="flex gap-5 text-sm font-medium">
        {siteNav.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className={linkClass}>
              {t(item.label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The same links behind one button, for a phone or a narrow window, where a
 * row of them would push the account off the screen.
 */
export function SiteNavMenu() {
  const t = useTranslations();

  return (
    <div className="lg:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label="Menu"
            title="Menu"
            data-site-menu
          >
            <HugeiconsIcon icon={Menu01Icon} className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <nav aria-label={t("Principal")}>
            {siteNav.map((item) => (
              <DropdownMenuItem key={item.href} asChild className="py-2 text-base">
                <Link href={item.href}>{t(item.label)}</Link>
              </DropdownMenuItem>
            ))}
          </nav>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
