import { countryCentres } from "@/lib/country-centres";
import { provinceCentres } from "@/lib/province-centres";
import { provinces } from "@/lib/provinces";

/** What the map knows about a project: enough to place it and to list it. */
export interface MapProject {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  logoUrl: string | null;
  mainCategory: string | null;
  secondaryCategories: string[];
  /** ISO code in lower case, "ao" for Angola. Null when no base was declared. */
  country: string | null;
  province: string | null;
}

export interface MapFilters {
  /** The whole world, or Angola alone. */
  world: boolean;
  country: string;
  province: string;
  category: string;
}

/** A point as MapLibre wants it: longitude first. */
export type LngLat = [number, number];

export interface MapMarker {
  key: string;
  position: LngLat;
  /** The place, for people: "Huambo, Angola". */
  place: string;
  ids: string[];
}

const lngLat = ([lat, lng]: readonly [number, number]): LngLat => [lng, lat];

const provinceNames = new Map<string, string>(provinces.map((item) => [item.key, item.name]));

function isProvince(key: string | null): key is keyof typeof provinceCentres {
  return key !== null && key in provinceCentres;
}

/** Whether a project belongs to what the filters ask for. Projects with no base pass the place filters only when none is set. */
export function matchesFilters(project: MapProject, filters: MapFilters): boolean {
  if (
    filters.category &&
    project.mainCategory !== filters.category &&
    !project.secondaryCategories.includes(filters.category)
  ) {
    return false;
  }
  if (filters.world) {
    return !filters.country || project.country === filters.country;
  }
  if (project.country !== null && project.country !== "ao") {
    return false;
  }
  return !filters.province || (project.country === "ao" && project.province === filters.province);
}

/** Where a project's base is, in words. */
export function placeName(project: MapProject, countryName: (code: string) => string): string {
  if (!project.country) {
    return "Sem base declarada";
  }
  const country = countryName(project.country);
  const province = project.country === "ao" ? provinceNames.get(project.province ?? "") : undefined;
  return province ? `${province}, ${country}` : country;
}

/** Where on the map a project goes: its province in Angola, otherwise the middle of its country. */
export function positionOf(project: MapProject): LngLat | null {
  if (!project.country) {
    return null;
  }
  if (project.country === "ao" && isProvince(project.province)) {
    return lngLat(provinceCentres[project.province]);
  }
  const centre = countryCentres[project.country];
  return centre ? lngLat(centre) : null;
}

/**
 * One marker per place, each with the projects based there. Seen from far
 * away, the provinces of Angola are gathered into one marker for the country.
 */
export function mapMarkers(
  projects: MapProject[],
  byCountry: boolean,
  countryName: (code: string) => string,
): MapMarker[] {
  const markers = new Map<string, MapMarker>();
  for (const project of projects) {
    const country = project.country;
    const centre = country ? countryCentres[country] : undefined;
    const position = byCountry ? (centre ? lngLat(centre) : null) : positionOf(project);
    if (!country || !position) {
      continue;
    }
    const key = position.join(",");
    const marker = markers.get(key) ?? {
      key,
      position,
      place: byCountry ? countryName(country) : placeName(project, countryName),
      ids: [],
    };
    marker.ids.push(project.id);
    markers.set(key, marker);
  }
  return [...markers.values()];
}
