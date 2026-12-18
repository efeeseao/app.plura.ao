"use client";

// Adapted from the project map of Hub Digital Cabo Verde (AGPL-3.0-only).
import { useMemo, useState } from "react";

import { Link } from "@/components/link";
import { PaginationBar } from "@/components/list-pagination";
import { ProjectLogo } from "@/components/project-logo";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/features/i18n/use-translations";
import {
  type LngLat,
  type MapFilters,
  type MapMarker,
  mapMarkers,
  type MapProject,
  matchesFilters,
  placeName,
  positionOf,
} from "@/features/map/markers";
import { type MapCamera, ProjectMap } from "@/features/map/project-map";
import { categoryGroups } from "@/lib/categories";
import { countryCentres } from "@/lib/country-centres";
import { slicePage } from "@/lib/pagination";
import { angolaBounds, provinceCentres } from "@/lib/province-centres";
import { provinces } from "@/lib/provinces";
import { cn } from "@/lib/utils";

const lngLat = ([lat, lng]: readonly [number, number]): LngLat => [lng, lat];
const ANGOLA: [LngLat, LngLat] = [lngLat(angolaBounds[0]), lngLat(angolaBounds[1])];

function cameraFor(filters: MapFilters, selected: MapProject | undefined): MapCamera {
  const spot = selected && positionOf(selected);
  if (selected && spot) {
    const inProvince = selected.country === "ao" && selected.province;
    return { key: `project:${selected.id}`, center: spot, zoom: inProvince ? 6.5 : 4 };
  }
  if (filters.world) {
    const centre = countryCentres[filters.country];
    return centre
      ? { key: `country:${filters.country}`, center: lngLat(centre), zoom: 4 }
      : { key: "world", center: [10, 12], zoom: 1.4 };
  }
  const province = provinces.find((item) => item.key === filters.province);
  return province
    ? { key: `province:${province.key}`, center: lngLat(provinceCentres[province.key]), zoom: 6.5 }
    : { key: "angola", bounds: ANGOLA };
}

interface MapExplorerProps {
  projects: MapProject[];
  /** Country codes with their Portuguese names, Angola included. */
  countries: { code: string; name: string }[];
}

/** The map page: Angola or the world, filters, the map and the projects on it. */
export function MapExplorer({ projects, countries }: MapExplorerProps) {
  const t = useTranslations();

  const [filters, setFilters] = useState<MapFilters>({
    world: false,
    country: "",
    province: "",
    category: "",
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [group, setGroup] = useState<MapMarker | null>(null);
  const [far, setFar] = useState(false);
  const [page, setPage] = useState(1);

  const countryName = useMemo(() => {
    const names = new Map(countries.map((country) => [country.code, country.name]));
    return (code: string) => names.get(code) ?? code.toUpperCase();
  }, [countries]);
  // Only the countries that have a project are worth offering as a filter.
  const usedCountries = useMemo(() => {
    const used = new Set(projects.map((project) => project.country));
    return countries.filter((country) => used.has(country.code));
  }, [projects, countries]);

  const visible = useMemo(
    () => projects.filter((project) => matchesFilters(project, filters)),
    [projects, filters],
  );
  const markers = useMemo(
    () => mapMarkers(visible, filters.world && far, countryName),
    [visible, filters.world, far, countryName],
  );
  const selected = visible.find((project) => project.id === selectedId);
  const selectedKey = markers.find((marker) => selectedId && marker.ids.includes(selectedId))?.key;
  const unplaced = visible.filter((project) => !positionOf(project)).length;
  const listed = group ? visible.filter((project) => group.ids.includes(project.id)) : visible;
  const listing = slicePage(listed, page);
  const activeFilters = [
    filters.world ? filters.country : filters.province,
    filters.category,
  ].filter(Boolean).length;

  const change = (next: Partial<MapFilters>) => {
    setPage(1);
    setFilters((current) => ({ ...current, ...next }));
    setSelectedId(null);
    setGroup(null);
  };

  return (
    <div className="grid lg:h-[calc(100dvh-4rem-1px)] lg:grid-cols-[24rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[27rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-3 border-b p-4 lg:border-r lg:border-b-0 lg:pb-2">
        <h1 className="font-heading text-xl font-extrabold tracking-tight">
          {t("Mapa dos projectos")}
        </h1>
        <div
          role="group"
          aria-label={t("Região do mapa")}
          className="flex gap-1 rounded-xl border bg-background p-1"
        >
          <Button
            type="button"
            variant={filters.world ? "ghost" : "default"}
            aria-pressed={!filters.world}
            className="h-10 flex-1"
            onClick={() => {
              change({ world: false, country: "" });
            }}
          >
            Angola
          </Button>
          <Button
            type="button"
            variant={filters.world ? "default" : "ghost"}
            aria-pressed={filters.world}
            className="h-10 flex-1"
            onClick={() => {
              change({ world: true, province: "" });
            }}
          >
            {t("Mundo e diáspora")}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          {filters.world ? (
            <SelectField
              label={t("País")}
              placeholder={t("Todos os países")}
              value={filters.country}
              onChange={(event) => {
                change({ country: event.currentTarget.value });
              }}
            >
              {usedCountries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </SelectField>
          ) : (
            <SelectField
              label={t("Província")}
              placeholder={t("Todas as províncias")}
              value={filters.province}
              onChange={(event) => {
                change({ province: event.currentTarget.value });
              }}
            >
              {provinces.map((province) => (
                <option key={province.key} value={province.key}>
                  {province.name}
                </option>
              ))}
            </SelectField>
          )}
          <SelectField
            label={t("Categoria")}
            placeholder={t("Todas as categorias")}
            value={filters.category}
            onChange={(event) => {
              change({ category: event.currentTarget.value });
            }}
          >
            {categoryGroups.map((item) => (
              <optgroup key={item.key} label={t(item.name)}>
                {item.categories.map((category) => (
                  <option key={category.key} value={category.key}>
                    {t(category.name)}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
        </div>
      </div>

      <div className="h-[55dvh] min-h-80 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto">
        <ProjectMap
          markers={markers}
          selectedKey={selectedKey ?? null}
          camera={cameraFor(filters, selected)}
          label={
            filters.world ? t("Mapa mundial dos projectos") : t("Mapa dos projectos em Angola")
          }
          onFarChange={setFar}
          onPick={(marker) => {
            setPage(1);
            setGroup(marker);
            setSelectedId(marker.ids.length === 1 ? (marker.ids[0] ?? null) : null);
          }}
        />
      </div>

      <section
        aria-label={t("Projectos no mapa")}
        className="flex flex-col gap-3 p-4 lg:overflow-y-auto lg:border-r lg:pt-2"
      >
        <div role="status" className="text-sm text-muted-foreground">
          {visible.length === 0 ? (
            <p>
              {activeFilters > 0
                ? t("Nenhum projecto corresponde a estes filtros.")
                : filters.world
                  ? t("Ainda não há projectos publicados.")
                  : t("Ainda não há projectos com base em Angola.")}
            </p>
          ) : group ? (
            <p>
              <span className="font-semibold text-foreground">{group.place}</span>
              {" · "}
              {listed.length === 1 ? t("1 projecto") : t`${listed.length} projectos`}
            </p>
          ) : (
            <p>
              {visible.length === 1 ? t("1 projecto") : t`${visible.length} projectos`}
              {unplaced > 0 && t` · ${unplaced} sem base declarada`}
            </p>
          )}
        </div>
        {(group ?? activeFilters > 0) && (
          <div className="flex flex-wrap gap-2">
            {group && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setPage(1);
                  setGroup(null);
                  setSelectedId(null);
                }}
              >
                {t("Ver todos os projectos")}
              </Button>
            )}
            {activeFilters > 0 && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  change({ country: "", province: "", category: "" });
                }}
              >
                {t("Limpar filtros")}
              </Button>
            )}
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {listing.items.map((project) => {
            const isSelected = project.id === selectedId;
            return (
              <li
                key={project.id}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-muted/50",
                  isSelected && "border-primary bg-lime/25 hover:bg-lime/25",
                )}
              >
                <ProjectLogo
                  name={project.name}
                  logoUrl={project.logoUrl}
                  className="size-12 rounded-xl text-xl"
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className="text-left text-sm leading-5 font-semibold text-pretty outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                    onClick={() => {
                      setSelectedId(isSelected ? null : project.id);
                    }}
                  >
                    {project.name}
                  </button>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {placeName(project, countryName)}
                  </p>
                </div>
                <Button asChild size="sm" variant="secondary" className="relative z-10 shrink-0">
                  <Link href={`/projectos/${project.slug}`}>{t("Ver projecto")}</Link>
                </Button>
              </li>
            );
          })}
        </ul>
        <PaginationBar
          page={listing.page}
          pages={listing.pages}
          label={t("Páginas dos projectos no mapa")}
          previous={
            listing.page > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPage(listing.page - 1);
                }}
              >
                {t("Anterior")}
              </Button>
            )
          }
          next={
            listing.page < listing.pages && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPage(listing.page + 1);
                }}
              >
                {t("Seguinte")}
              </Button>
            )
          }
        />
        <p className="mt-auto pt-2 text-xs leading-5 text-muted-foreground">
          {t(
            "Cada marcador junta os projectos de uma província ou de um país. A posição é aproximada: é a base que cada projecto declarou, não uma morada.",
          )}
        </p>
      </section>
    </div>
  );
}
