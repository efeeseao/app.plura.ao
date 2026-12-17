import { describe, expect, it } from "vitest";

import {
  mapMarkers,
  type MapProject,
  matchesFilters,
  placeName,
  positionOf,
} from "@/features/map/markers";
import { countryCentres } from "@/lib/country-centres";
import { angolaBounds, provinceCentres } from "@/lib/province-centres";
import { provinces } from "@/lib/provinces";

const names = (code: string) => ({ ao: "Angola", pt: "Portugal" })[code] ?? code;
const project = (over: Partial<MapProject>): MapProject => ({
  id: "p",
  slug: "p",
  name: "P",
  tagline: "",
  logoUrl: null,
  mainCategory: "health",
  secondaryCategories: [],
  country: "ao",
  province: "huambo",
  ...over,
});
const all = { world: false, country: "", province: "", category: "" };

describe("provinceCentres", () => {
  it("has a centre inside Angola for each of the 21 provinces", () => {
    expect(Object.keys(provinceCentres).sort()).toEqual(provinces.map((item) => item.key).sort());
    for (const [lat, lng] of Object.values(provinceCentres)) {
      expect(lat).toBeGreaterThan(angolaBounds[0][0]);
      expect(lat).toBeLessThan(angolaBounds[1][0]);
      expect(lng).toBeGreaterThan(angolaBounds[0][1]);
      expect(lng).toBeLessThan(angolaBounds[1][1]);
    }
  });

  it("keeps each province apart from the others", () => {
    const spots = Object.values(provinceCentres).map((centre) => centre.join(","));
    expect(new Set(spots).size).toBe(spots.length);
  });
});

describe("positionOf", () => {
  it("puts a project in Angola on its province, longitude first", () => {
    expect(positionOf(project({}))).toEqual([15.7, -12.6]);
  });

  it("puts a project in Angola without a province in the middle of the country", () => {
    const [lat, lng] = countryCentres.ao ?? [0, 0];
    expect(positionOf(project({ province: null }))).toEqual([lng, lat]);
  });

  it("puts a project abroad in the middle of its country, whatever province it carries", () => {
    const [lat, lng] = countryCentres.pt ?? [0, 0];
    expect(positionOf(project({ country: "pt", province: "huambo" }))).toEqual([lng, lat]);
  });

  it("has no place for a project with no base or an unknown country", () => {
    expect(positionOf(project({ country: null }))).toBeNull();
    expect(positionOf(project({ country: "zz" }))).toBeNull();
  });
});

describe("placeName", () => {
  it("names the province only in Angola", () => {
    expect(placeName(project({}), names)).toBe("Huambo, Angola");
    expect(placeName(project({ country: "pt" }), names)).toBe("Portugal");
    expect(placeName(project({ country: null }), names)).toBe("Sem base declarada");
  });
});

describe("matchesFilters", () => {
  it("keeps Angola's map to Angola, and lets projects with no base stay in the list", () => {
    expect(matchesFilters(project({}), all)).toBe(true);
    expect(matchesFilters(project({ country: "pt" }), all)).toBe(false);
    expect(matchesFilters(project({ country: null, province: null }), all)).toBe(true);
  });

  it("filters by province, country and category", () => {
    expect(matchesFilters(project({}), { ...all, province: "luanda" })).toBe(false);
    expect(matchesFilters(project({ country: null }), { ...all, province: "huambo" })).toBe(false);
    expect(matchesFilters(project({ country: "pt" }), { ...all, world: true, country: "pt" })).toBe(
      true,
    );
    expect(matchesFilters(project({}), { ...all, world: true, country: "pt" })).toBe(false);
    expect(matchesFilters(project({}), { ...all, category: "payments" })).toBe(false);
    expect(
      matchesFilters(project({ secondaryCategories: ["payments"] }), {
        ...all,
        category: "payments",
      }),
    ).toBe(true);
  });
});

describe("mapMarkers", () => {
  const projects = [
    project({ id: "a" }),
    project({ id: "b" }),
    project({ id: "c", province: "luanda" }),
    project({ id: "d", country: "pt", province: null }),
    project({ id: "e", country: null, province: null }),
  ];

  it("gathers the projects of one province into one marker", () => {
    const markers = mapMarkers(projects, false, names);
    expect(markers.map((marker) => [marker.place, marker.ids])).toEqual([
      ["Huambo, Angola", ["a", "b"]],
      ["Luanda, Angola", ["c"]],
      ["Portugal", ["d"]],
    ]);
  });

  it("gathers a whole country into one marker when seen from far away", () => {
    const markers = mapMarkers(projects, true, names);
    expect(markers.map((marker) => [marker.place, marker.ids])).toEqual([
      ["Angola", ["a", "b", "c"]],
      ["Portugal", ["d"]],
    ]);
  });
});
