"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";
import { pageHref, type SearchParams } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export function PaginationBar({
  page,
  pages,
  label,
  previous,
  next,
  className,
}: {
  page: number;
  pages: number;
  label: string;
  previous?: ReactNode;
  next?: ReactNode;
  className?: string;
}) {
  const t = useTranslations();

  if (pages <= 1) {
    return null;
  }
  return (
    <nav
      aria-label={label}
      className={cn("mt-5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1", className)}
    >
      <div>{previous}</div>
      <p className="order-last w-full text-center text-sm text-muted-foreground tabular-nums min-[25rem]:order-none min-[25rem]:w-auto">
        {t("Página ")}
        {page}
        {t(" de ")}
        {pages}
      </p>
      <div>{next}</div>
    </nav>
  );
}

export function ListPagination({
  path,
  params,
  pagination,
  pageKey,
  anchor,
  label = "Páginas",
  replace,
  className,
}: {
  path: string;
  params: SearchParams;
  pagination: { page: number; pages: number };
  pageKey?: string;
  anchor?: string;
  label?: string;
  replace?: boolean;
  className?: string;
}) {
  const t = useTranslations();

  const { page, pages } = pagination;
  return (
    <PaginationBar
      page={page}
      pages={pages}
      label={label}
      className={className}
      previous={
        page > 1 && (
          <Button asChild variant="outline" size="sm">
            <Link
              href={pageHref(path, params, page - 1, pageKey, anchor)}
              rel="prev"
              replace={replace}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
              {t("Anterior")}
            </Link>
          </Button>
        )
      }
      next={
        page < pages && (
          <Button asChild variant="outline" size="sm">
            <Link
              href={pageHref(path, params, page + 1, pageKey, anchor)}
              rel="next"
              replace={replace}
            >
              {t("Seguinte")}
              <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
            </Link>
          </Button>
        )
      }
    />
  );
}
