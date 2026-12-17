// Adapted from the project map of Hub Digital Cabo Verde (AGPL-3.0-only).
import { type ExpressionSpecification, type StyleSpecification } from "maplibre-gl";

import { provinceCentres } from "@/lib/province-centres";
import { provinces } from "@/lib/provinces";

// A deliberately quiet map: land, sea, province names and little else. The
// vector tiles (OpenStreetMap data in the OpenMapTiles schema) come from
// OpenFreeMap, which is free and needs no key. Every layer is ours, so
// anything here can be shown, hidden or recoloured.
// https://openfreemap.org and https://openmaptiles.org/schema/
const OPENFREEMAP = "https://tiles.openfreemap.org";

export interface MapPalette {
  land: string;
  sea: string;
  border: string;
  road: string;
  label: string;
  halo: string;
}

type Rgb = [number, number, number];

/** Resolves any CSS colour (oklch, var(), color-mix) to RGB by painting one pixel. */
function toRgb(element: Element, value: string): Rgb {
  const probe = document.createElement("span");
  probe.style.color = value;
  element.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) {
    return [128, 128, 128];
  }
  context.fillStyle = resolved;
  context.fillRect(0, 0, 1, 1);
  const [r = 128, g = 128, b = 128] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const mix = (a: Rgb, b: Rgb, amount: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * amount),
  Math.round(a[1] + (b[1] - a[1]) * amount),
  Math.round(a[2] + (b[2] - a[2]) * amount),
];

const css = ([r, g, b]: Rgb) => `rgb(${r}, ${g}, ${b})`;

/** The map's colours, read from the theme of the page it is on. */
export function readPalette(element: Element): MapPalette {
  const land = toRgb(element, "var(--background)");
  const muted = toRgb(element, "var(--muted)");
  const primary = toRgb(element, "var(--primary)");
  const foreground = toRgb(element, "var(--foreground)");
  // The sea is the darker surface, with a hint of the brand blue.
  const sea = mix(muted, primary, 0.16);
  return {
    land: css(land),
    sea: css(sea),
    border: css(mix(land, foreground, 0.3)),
    road: css(mix(land, foreground, 0.14)),
    label: css(mix(land, foreground, 0.62)),
    halo: css(mix(land, sea, 0.5)),
  };
}

/** Portuguese name when the map has one. */
const placeName: ExpressionSpecification = [
  "coalesce",
  ["get", "name:pt"],
  ["get", "name_int"],
  ["get", "name"],
];

const provinceLabelsSource = {
  type: "geojson" as const,
  data: {
    type: "FeatureCollection" as const,
    features: provinces.map((province) => ({
      type: "Feature" as const,
      properties: { name: province.name },
      geometry: {
        type: "Point" as const,
        coordinates: [provinceCentres[province.key][1], provinceCentres[province.key][0]],
      },
    })),
  },
};

export function cleanMapStyle(palette: MapPalette): StyleSpecification {
  const text = {
    "text-color": palette.label,
    "text-halo-color": palette.halo,
    "text-halo-width": 1.2,
  };
  return {
    version: 8,
    glyphs: `${OPENFREEMAP}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      openmaptiles: { type: "vector", url: `${OPENFREEMAP}/planet` },
      provinces: provinceLabelsSource,
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": palette.land } },
      {
        id: "sea",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "water",
        paint: { "fill-color": palette.sea },
      },
      // Borders between countries on land only: no maritime limits.
      {
        id: "borders",
        type: "line",
        source: "openmaptiles",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: {
          "line-color": palette.border,
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.4, 8, 1],
        },
      },
      // Limits between provinces, fainter than the borders of the country.
      {
        id: "province-limits",
        type: "line",
        source: "openmaptiles",
        "source-layer": "boundary",
        minzoom: 4,
        filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": palette.road, "line-width": 0.8 },
      },
      // Streets only once zoomed into a town, and never the ferry routes.
      {
        id: "roads",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 10,
        filter: [
          "in",
          ["get", "class"],
          ["literal", ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"]],
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": palette.road,
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.5, 14, 2.5],
        },
      },
      {
        id: "countries",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        maxzoom: 5,
        filter: ["==", ["get", "class"], "country"],
        layout: {
          "text-field": placeName,
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-max-width": 8,
        },
        paint: text,
      },
      {
        id: "towns",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        minzoom: 8,
        filter: ["in", ["get", "class"], ["literal", ["city", "town"]]],
        layout: {
          "text-field": placeName,
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
        },
        paint: text,
      },
      // Our own province names, under the project markers that sit on each province.
      {
        id: "province-names",
        type: "symbol",
        source: "provinces",
        minzoom: 4,
        maxzoom: 8,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 11,
          "text-anchor": "top",
          "text-offset": [0, 2.1],
          "text-max-width": 7,
        },
        paint: text,
      },
    ],
  };
}
