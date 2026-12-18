import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { pageHref, type SearchParams } from "@/lib/pagination";

export function PaginationBar({
  page,
  pages,
  label,
  previous,
  next,
}: {
  page: number;
  pages: number;
  label: string;
  previous?: ReactNode;
  next?: ReactNode;
}) {
  if (pages <= 1) {
    return null;
  }
  return (
    <nav
      aria-label={label}
      className="mt-5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1"
    >
      <div>{previous}</div>
      <p className="order-last w-full text-center text-sm text-muted-foreground tabular-nums min-[25rem]:order-none min-[25rem]:w-auto">
        Página {page} de {pages}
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
}: {
  path: string;
  params: SearchParams;
  pagination: { page: number; pages: number };
  pageKey?: string;
  anchor?: string;
  label?: string;
  replace?: boolean;
}) {
  const { page, pages } = pagination;
  return (
    <PaginationBar
      page={page}
      pages={pages}
      label={label}
      previous={
        page > 1 && (
          <Button asChild variant="outline" size="sm">
            <Link
              href={pageHref(path, params, page - 1, pageKey, anchor)}
              rel="prev"
              replace={replace}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
              Anterior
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
              Seguinte
              <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
            </Link>
          </Button>
        )
      }
    />
  );
}
