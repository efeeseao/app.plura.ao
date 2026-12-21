"use client";

import { ArrowDown01Icon, FilterHorizontalIcon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";

import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localizedHref } from "@/features/i18n/locale";
import { useLocale } from "@/features/i18n/locale-provider";
import { useTranslations } from "@/features/i18n/use-translations";
import {
  angolaTieOptions,
  availabilityOptions,
  monetizationOptions,
  requestOptions,
  stageOptions,
} from "@/features/projects/options";
import {
  exploreHref,
  type ExploreParams,
  filterNames,
  parseExploreParams,
  periodOptions,
  sortOptions,
} from "@/features/projects/search";
import { categoryGroups } from "@/lib/categories";
import { type CountryOption } from "@/lib/countries";
import { provinces } from "@/lib/provinces";

interface Option {
  value: string;
  label: string;
}

function Options({ options }: { options: readonly Option[] }) {
  const t = useTranslations();
  return options.map((option) => (
    <option key={option.value} value={option.value}>
      {t(option.label)}
    </option>
  ));
}

interface ExploreFiltersProps {
  params: ExploreParams;
  countries: CountryOption[];
}

/**
 * The search box and the filters. It is a plain form that works on its own;
 * with scripts, picking a filter applies it at once and the address stays
 * clean, so a filtered search can be shared.
 */
export function ExploreFilters({ params, countries }: ExploreFiltersProps) {
  const locale = useLocale();
  const t = useTranslations();

  const router = useRouter();
  const searchId = useId();
  const [pending, startTransition] = useTransition();
  const activeCount = filterNames.filter((name) => name !== "q" && params[name]).length;

  const apply = (form: HTMLFormElement) => {
    const raw = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    startTransition(() => {
      // A new search always starts on the first page.
      router.push(
        localizedHref(exploreHref({ ...parseExploreParams(raw), pagina: undefined }), locale),
      );
    });
  };
  const onPick = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (event.currentTarget.form) {
      apply(event.currentTarget.form);
    }
  };

  return (
    <form
      action={localizedHref("/projectos", locale)}
      role="search"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        apply(event.currentTarget);
      }}
      className="rounded-2xl border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 basis-60 gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor={searchId} className="sr-only">
              {t("Pesquisar projectos")}
            </label>
            <HugeiconsIcon
              icon={Search01Icon}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={searchId}
              type="search"
              name="q"
              defaultValue={params.q ?? ""}
              maxLength={80}
              placeholder={t("Pesquisar por nome, descrição ou categoria")}
              className="h-11 pl-10"
            />
          </div>
          <Button type="submit" size="lg" className="h-11 shrink-0">
            {t("Pesquisar")}
          </Button>
        </div>
        <div className="min-w-0 flex-1 basis-40 sm:flex-none sm:basis-52">
          <SelectField
            label={t("Ordem")}
            name="ordem"
            placeholder={t("Mais recentes")}
            defaultValue={params.ordem === "recentes" ? "" : (params.ordem ?? "")}
            onChange={onPick}
          >
            <Options options={sortOptions.filter((option) => option.value !== "recentes")} />
          </SelectField>
        </div>
      </div>

      <details open={activeCount > 0} className="group mt-3 border-t pt-2">
        <summary className="flex min-h-10 w-fit cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <HugeiconsIcon icon={FilterHorizontalIcon} className="size-4" aria-hidden />
          {t("Filtros")}
          {activeCount > 0 && (
            <span className="rounded-md bg-lime/35 px-1.5 text-xs tabular-nums">{activeCount}</span>
          )}
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SelectField
            label={t("Categoria")}
            name="categoria"
            placeholder={t("Todas")}
            defaultValue={params.categoria ?? ""}
            onChange={onPick}
          >
            {categoryGroups.map((group) => (
              <optgroup key={group.key} label={t(group.name)}>
                <Options
                  options={group.categories.map((item) => ({ value: item.key, label: item.name }))}
                />
              </optgroup>
            ))}
          </SelectField>
          <SelectField
            label={t("Fase")}
            name="fase"
            placeholder={t("Todas")}
            defaultValue={params.fase ?? ""}
            onChange={onPick}
          >
            <Options options={stageOptions} />
          </SelectField>
          <SelectField
            label={t("Disponibilidade")}
            name="disponibilidade"
            placeholder={t("Todas")}
            defaultValue={params.disponibilidade ?? ""}
            onChange={onPick}
          >
            <Options options={availabilityOptions} />
          </SelectField>
          <SelectField
            label={t("O projecto procura")}
            name="procura"
            placeholder={t("Qualquer coisa")}
            defaultValue={params.procura ?? ""}
            onChange={onPick}
          >
            <Options options={requestOptions} />
          </SelectField>
          <SelectField
            label={t("Província")}
            name="provincia"
            placeholder={t("Todas")}
            defaultValue={params.provincia ?? ""}
            onChange={onPick}
          >
            <Options
              options={provinces.map((province) => ({ value: province.key, label: province.name }))}
            />
          </SelectField>
          <SelectField
            label={t("País da base")}
            name="pais"
            placeholder={t("Todos")}
            defaultValue={params.pais ?? ""}
            onChange={onPick}
          >
            <option value="ao">Angola</option>
            <Options
              options={countries.map((country) => ({ value: country.code, label: country.name }))}
            />
          </SelectField>
          <SelectField
            label={t("Ligação a Angola")}
            name="ligacao"
            placeholder={t("Qualquer")}
            defaultValue={params.ligacao ?? ""}
            onChange={onPick}
          >
            <Options options={angolaTieOptions} />
          </SelectField>
          <SelectField
            label={t("Modelo de receita")}
            name="modelo"
            placeholder={t("Todos")}
            defaultValue={params.modelo ?? ""}
            onChange={onPick}
          >
            <Options options={monetizationOptions} />
          </SelectField>
          <SelectField
            label={t("Publicado")}
            name="periodo"
            placeholder={t("Em qualquer altura")}
            defaultValue={params.periodo ?? ""}
            onChange={onPick}
          >
            <Options options={periodOptions} />
          </SelectField>
        </div>
      </details>
    </form>
  );
}
