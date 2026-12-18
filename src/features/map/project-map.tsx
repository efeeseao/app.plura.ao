"use client";

// Adapted from the project map of Hub Digital Cabo Verde (AGPL-3.0-only).
import "maplibre-gl/dist/maplibre-gl.css";

import type * as MapLibre from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useLocale } from "@/features/i18n/locale-provider";
import { type Translate, translations } from "@/features/i18n/translate";
import { cleanMapStyle, readPalette } from "@/features/map/map-style";
import { type LngLat, type MapMarker } from "@/features/map/markers";
import { cn } from "@/lib/utils";

// Copied there from the package on install: see scripts/copy-map-worker.mjs.
const WORKER_URL = "/vendor/maplibre-gl-worker.mjs";
const MIN_ZOOM = 1;
const MAX_ZOOM = 12;
/** Up to this zoom the world is seen from far away, and markers gather by country. */
export const FAR_ZOOM = 3;
const PADDING = 40;

/** Where the map should look. A new `key` moves it; the same key leaves it where the person put it. */
export interface MapCamera {
  key: string;
  bounds?: [LngLat, LngLat];
  center?: LngLat;
  zoom?: number;
}

interface ProjectMapProps {
  markers: MapMarker[];
  /** The marker that holds the selected project, if any. */
  selectedKey: string | null;
  camera: MapCamera;
  label: string;
  onPick: (marker: MapMarker) => void;
  /** Told when the map goes from near to far or back. */
  onFarChange: (far: boolean) => void;
}

function markerElement(marker: MapMarker, selected: boolean, t: Translate) {
  // MapLibre moves the outer element with `transform`; the look and the hover
  // growth live on the inner one so they never fight over it.
  const element = document.createElement("div");
  const body = document.createElement("div");
  body.className = cn(
    "flex size-11 items-center justify-center rounded-full border-2 border-primary font-heading text-sm font-extrabold shadow-md transition-[scale] duration-150 hover:scale-110",
    selected ? "bg-primary text-primary-foreground" : "bg-lime text-navy",
  );
  body.textContent = String(marker.ids.length);
  element.appendChild(body);
  element.tabIndex = 0;
  element.setAttribute("role", "button");
  element.setAttribute(
    "aria-label",
    `${marker.place}: ${marker.ids.length === 1 ? t("1 projecto") : t`${marker.ids.length} projectos`}`,
  );
  element.className =
    "cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring";
  return element;
}

/** The map itself: a marker per place, with how many projects are based there. */
export function ProjectMap({
  markers,
  selectedKey,
  camera,
  label,
  onPick,
  onFarChange,
}: ProjectMapProps) {
  const locale = useLocale();
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre.Map | null>(null);
  const lib = useRef<typeof MapLibre | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const pick = useEffectEvent(onPick);
  const reportFar = useEffectEvent(onFarChange);
  const firstCamera = useEffectEvent(() => camera);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    void import("maplibre-gl")
      .then((maplibre) => {
        const element = container.current;
        if (cancelled || !element) {
          return;
        }
        maplibre.setWorkerUrl(WORKER_URL);
        const start = firstCamera();
        const instance = new maplibre.Map({
          container: element,
          style: cleanMapStyle(readPalette(element)),
          ...(start.bounds
            ? { bounds: start.bounds, fitBoundsOptions: { padding: PADDING } }
            : { center: start.center ?? [0, 25], zoom: start.zoom ?? MIN_ZOOM }),
          minZoom: MIN_ZOOM,
          maxZoom: MAX_ZOOM,
          // A flat, north-up map: no rotating or tilting by accident.
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: false,
        });
        instance.touchZoomRotate.disableRotation();
        instance.keyboard.disableRotation();
        instance.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
        instance.addControl(
          new maplibre.AttributionControl({
            compact: true,
            customAttribution:
              '<a href="https://github.com/mledoze/countries">Countries (ODbL)</a>',
          }),
          "bottom-right",
        );
        // Start with the credits folded into the (i) button, out of the way on a phone.
        void instance.once("idle", () => {
          element
            .querySelector(".maplibregl-ctrl-attrib")
            ?.classList.remove("maplibregl-compact-show");
        });
        instance.on("zoomend", () => {
          reportFar(instance.getZoom() <= FAR_ZOOM);
        });
        resizeObserver = new ResizeObserver(() => {
          instance.resize();
        });
        resizeObserver.observe(element);
        lib.current = maplibre;
        map.current = instance;
        reportFar(instance.getZoom() <= FAR_ZOOM);
        setReady(true);
      })
      .catch((error: unknown) => {
        console.error("The map could not start", error);
        if (!cancelled) {
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const maplibre = lib.current;
    const instance = map.current;
    if (!ready || !maplibre || !instance) {
      return;
    }
    const t = translations(locale);
    const placed = markers.map((marker) => {
      const element = markerElement(marker, marker.key === selectedKey, t);
      const popup = new maplibre.Popup({
        closeButton: false,
        closeOnClick: false,
        anchor: "bottom",
        offset: 26,
        maxWidth: "260px",
        className: "project-map-popup",
      }).setText(marker.place);
      const show = () => popup.setLngLat(marker.position).addTo(instance);
      const hide = () => popup.remove();
      element.addEventListener("mouseenter", show);
      element.addEventListener("mouseleave", hide);
      element.addEventListener("focus", show);
      element.addEventListener("blur", hide);
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        pick(marker);
      });
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          pick(marker);
        }
      });
      return {
        popup,
        placed: new maplibre.Marker({ element }).setLngLat(marker.position).addTo(instance),
      };
    });
    return () => {
      for (const item of placed) {
        item.popup.remove();
        item.placed.remove();
      }
    };
  }, [ready, markers, selectedKey, locale]);

  const { key, bounds, center, zoom } = camera;
  const boundsKey = bounds?.flat().join(",");
  const centerKey = center?.join(",");
  const lastKey = useRef(key);
  useEffect(() => {
    const instance = map.current;
    // The map was created looking at its first camera: only later ones move it.
    if (!ready || !instance || lastKey.current === key) {
      return;
    }
    lastKey.current = key;
    if (bounds) {
      instance.fitBounds(bounds, { padding: PADDING, animate: false });
    } else if (center) {
      instance.jumpTo({ center, zoom: zoom ?? instance.getZoom() });
    }
    // The pieces of the camera are compared by value, through their keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, boundsKey, centerKey, zoom]);

  return (
    <div className="relative h-full w-full bg-muted">
      <div ref={container} role="region" aria-label={label} className="project-map h-full w-full" />
      {failed && (
        <p
          role="alert"
          className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground"
        >
          {translations(locale)(
            "Não foi possível mostrar o mapa. A lista de projectos continua disponível.",
          )}
        </p>
      )}
    </div>
  );
}
