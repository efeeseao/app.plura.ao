"use client";

import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/features/onboarding/onboarding-flow";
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
  return options.map((option) => (
    <option key={option.value} value={option.value}>
      {option.label}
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
  const router = useRouter();
  const searchId = useId();
  const [pending, startTransition] = useTransition();
  const more = Boolean(params.modelo ?? params.ligacao ?? params.pais ?? params.periodo);

  const apply = (form: HTMLFormElement) => {
    const raw = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    startTransition(() => {
      // A new search always starts on the first page.
      router.push(exploreHref({ ...parseExploreParams(raw), pagina: undefined }));
    });
  };
  const onPick = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (event.currentTarget.form) {
      apply(event.currentTarget.form);
    }
  };

  return (
    <form
      action="/projectos"
      role="search"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        apply(event.currentTarget);
      }}
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm"
    >
      <div className="flex gap-2 lg:flex-col">
        <div className="relative flex-1">
          <label htmlFor={searchId} className="sr-only">
            Pesquisar projectos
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
            placeholder="Pesquisar por nome, descrição ou categoria"
            className="h-11 pl-10"
          />
        </div>
        <Button type="submit" size="lg" className="h-11">
          Pesquisar
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <SelectField
          label="Categoria"
          name="categoria"
          placeholder="Todas"
          defaultValue={params.categoria ?? ""}
          onChange={onPick}
        >
          {categoryGroups.map((group) => (
            <optgroup key={group.key} label={group.name}>
              <Options
                options={group.categories.map((item) => ({ value: item.key, label: item.name }))}
              />
            </optgroup>
          ))}
        </SelectField>
        <SelectField
          label="Fase"
          name="fase"
          placeholder="Todas"
          defaultValue={params.fase ?? ""}
          onChange={onPick}
        >
          <Options options={stageOptions} />
        </SelectField>
        <SelectField
          label="Disponibilidade"
          name="disponibilidade"
          placeholder="Todas"
          defaultValue={params.disponibilidade ?? ""}
          onChange={onPick}
        >
          <Options options={availabilityOptions} />
        </SelectField>
        <SelectField
          label="O projecto procura"
          name="procura"
          placeholder="Qualquer coisa"
          defaultValue={params.procura ?? ""}
          onChange={onPick}
        >
          <Options options={requestOptions} />
        </SelectField>
        <SelectField
          label="Província"
          name="provincia"
          placeholder="Todas"
          defaultValue={params.provincia ?? ""}
          onChange={onPick}
        >
          <Options
            options={provinces.map((province) => ({ value: province.key, label: province.name }))}
          />
        </SelectField>
        <SelectField
          label="Ordem"
          name="ordem"
          placeholder="Mais recentes"
          defaultValue={params.ordem === "recentes" ? "" : (params.ordem ?? "")}
          onChange={onPick}
        >
          <Options options={sortOptions.filter((option) => option.value !== "recentes")} />
        </SelectField>
      </div>

      <details open={more} className="group">
        <summary className="cursor-pointer rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          Mais filtros
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <SelectField
            label="País da base"
            name="pais"
            placeholder="Todos"
            defaultValue={params.pais ?? ""}
            onChange={onPick}
          >
            <option value="ao">Angola</option>
            <Options
              options={countries.map((country) => ({ value: country.code, label: country.name }))}
            />
          </SelectField>
          <SelectField
            label="Ligação a Angola"
            name="ligacao"
            placeholder="Qualquer"
            defaultValue={params.ligacao ?? ""}
            onChange={onPick}
          >
            <Options options={angolaTieOptions} />
          </SelectField>
          <SelectField
            label="Modelo de receita"
            name="modelo"
            placeholder="Todos"
            defaultValue={params.modelo ?? ""}
            onChange={onPick}
          >
            <Options options={monetizationOptions} />
          </SelectField>
          <SelectField
            label="Publicado"
            name="periodo"
            placeholder="Em qualquer altura"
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
