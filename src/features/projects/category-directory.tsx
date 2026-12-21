"use client";

import {
  ArrowRight01Icon,
  Briefcase01Icon,
  GridViewIcon,
  Hospital01Icon,
  LaptopIcon,
  Plant01Icon,
  Search01Icon,
  Store01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLocale } from "@/features/i18n/locale";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import { categoryGroups } from "@/lib/categories";
import { cn } from "@/lib/utils";

const icons = {
  technology: LaptopIcon,
  work: Briefcase01Icon,
  "local-life": Store01Icon,
  "public-services": Hospital01Icon,
  culture: UserGroupIcon,
  environment: Plant01Icon,
  other: GridViewIcon,
};

const searchText = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function CategoryDirectory({ counts }: { counts: Record<string, number> }) {
  const t = useTranslations();
  const locale = formatLocale(useLocale());
  const [query, setQuery] = useState("");
  const [onlyPopulated, setOnlyPopulated] = useState(false);
  const terms = searchText(query).trim().split(/\s+/).filter(Boolean);
  const groups = categoryGroups
    .map((group) => {
      const label = t(group.name);
      const categories = group.categories
        .map((category) => ({
          key: category.key,
          label: t(category.name),
          count: counts[category.key] ?? 0,
        }))
        .filter((category) => {
          const match = searchText(`${label} ${category.label}`);
          return (
            (!onlyPopulated || category.count > 0) && terms.every((term) => match.includes(term))
          );
        })
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, locale));
      return { key: group.key, label, categories };
    })
    .filter(({ categories }) => categories.length > 0);
  const total = groups.reduce((sum, group) => sum + group.categories.length, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 sm:p-4">
        <div className="relative min-w-0 flex-1 basis-60">
          <HugeiconsIcon
            icon={Search01Icon}
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
            }}
            aria-label={t("Pesquisar categorias")}
            placeholder={t("Pesquisar categorias")}
            className="h-10 bg-background pl-9"
          />
        </div>
        <Button
          type="button"
          size="lg"
          variant={onlyPopulated ? "default" : "outline"}
          aria-pressed={onlyPopulated}
          className="min-h-10"
          onClick={() => {
            setOnlyPopulated(!onlyPopulated);
          }}
        >
          {t("Só com projectos")}
        </Button>
        <p role="status" className="text-sm text-muted-foreground tabular-nums">
          {total === 1 ? t("1 categoria") : t`${total.toLocaleString(locale)} categorias`}
        </p>
      </div>
      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed px-5 py-12 text-center">
          <h2 className="font-heading text-xl font-semibold">
            {t("Nenhuma categoria encontrada")}
          </h2>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setQuery("");
              setOnlyPopulated(false);
            }}
          >
            {t("Limpar filtros")}
          </Button>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav
            aria-label={t("Grupos de categorias")}
            className="flex flex-wrap gap-1.5 lg:sticky lg:top-5 lg:flex-col lg:gap-1 lg:rounded-2xl lg:border lg:bg-card lg:p-2"
          >
            {groups.map(({ key, label }) => (
              <a
                key={key}
                href={`#grupo-${key}`}
                className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-2 text-sm leading-snug font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 lg:border-transparent lg:bg-transparent"
              >
                <HugeiconsIcon
                  icon={icons[key]}
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                {label}
              </a>
            ))}
          </nav>
          <div className="grid min-w-0 gap-4">
            {groups.map((group) => (
              <section
                key={group.key}
                id={`grupo-${group.key}`}
                className="scroll-mt-5 rounded-2xl border bg-card p-3 sm:p-4"
              >
                <h2 className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-lime/30">
                    <HugeiconsIcon icon={icons[group.key]} className="size-4.5" aria-hidden />
                  </span>
                  {group.label}
                </h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {group.categories.map((category) => (
                    <li key={category.key} className="min-w-0">
                      <Link
                        href={`/projectos/categorias/${category.key}`}
                        className="group flex h-full min-h-11 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm transition-colors outline-none hover:border-foreground/30 hover:bg-muted/45 focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span className="min-w-0 flex-1 font-medium wrap-break-word">
                          {category.label}
                        </span>
                        <span
                          className={cn(
                            "min-w-6 shrink-0 rounded-md px-1 text-center text-xs font-semibold tabular-nums",
                            category.count
                              ? "bg-lime/35 text-foreground"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {category.count.toLocaleString(locale)}
                          <span className="sr-only">
                            {" "}
                            {t(category.count === 1 ? "projecto" : "projectos")}
                          </span>
                        </span>
                        <HugeiconsIcon
                          icon={ArrowRight01Icon}
                          className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
