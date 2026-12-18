"use client";

import { useEffect } from "react";

import { dayKeyOf } from "@/features/metrics/rules";

let cameFrom: string | undefined;
let lastSiteVisit: string | undefined;

/** Queues the metric without delaying navigation. */
function send(payload: Record<string, string>): boolean {
  try {
    return navigator.sendBeacon("/api/metricas", JSON.stringify(payload));
  } catch {
    return false;
  }
}

export function SiteVisitBeacon() {
  useEffect(() => {
    const day = dayKeyOf(new Date());
    if (lastSiteVisit !== day && send({ kind: "site-visit" })) {
      lastSiteVisit = day;
    }
  }, []);
  return null;
}

/**
 * Remembers the page a click was made on. Moving between pages of Plura does
 * not reload the browser, so this is the only way to know where a visit to a
 * project came from.
 */
export function OriginTracker() {
  useEffect(() => {
    const remember = () => {
      cameFrom = window.location.pathname + window.location.search;
    };
    document.addEventListener("click", remember, true);
    return () => {
      document.removeEventListener("click", remember, true);
    };
  }, []);
  return null;
}

/**
 * On a published project's page: tells the server of the visit and of each
 * click on one of the project's links. The server decides what counts.
 */
export function MetricsBeacon({ projectId }: { projectId: string }) {
  useEffect(() => {
    const inside = cameFrom && !cameFrom.startsWith(window.location.pathname) ? cameFrom : "";
    cameFrom = undefined;
    send({ projectId, kind: "visit", from: inside || document.referrer });

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest<HTMLElement>("a[data-metric-link]")?.dataset.metricLink;
      if (link) {
        send({ projectId, kind: "click", link });
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("auxclick", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onClick);
    };
  }, [projectId]);
  return null;
}

/**
 * Counts the promotions and sponsors a person really had in front of them,
 * and the ones they clicked. An element says which one it is with
 * `data-promo-id`; it counts as seen once half of it has been on screen.
 */
export function PromotionTracker() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      return;
    }
    // What this page has already told the server: the server counts once a day anyway.
    const told = new Set<string>();
    const tell = (kind: "promo-view" | "promo-click", targetId: string | undefined) => {
      if (targetId && !told.has(kind + targetId)) {
        told.add(kind + targetId);
        send({ kind, targetId });
      }
    };
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target instanceof HTMLElement) {
            tell("promo-view", entry.target.dataset.promoId);
          }
        }
      },
      { threshold: 0.5 },
    );
    const watch = () => {
      for (const element of document.querySelectorAll("[data-promo-id]")) {
        // Observing again makes the observer report an element whose promotion changed.
        seen.unobserve(element);
        seen.observe(element);
      }
    };
    watch();
    const changes = new MutationObserver(watch);
    changes.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-promo-id"],
    });
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("a")) {
        tell("promo-click", target.closest<HTMLElement>("[data-promo-id]")?.dataset.promoId);
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("auxclick", onClick);
    return () => {
      seen.disconnect();
      changes.disconnect();
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onClick);
    };
  }, []);
  return null;
}
