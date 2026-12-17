"use client";

import { useEffect } from "react";

let cameFrom: string | undefined;

function send(payload: Record<string, string>) {
  try {
    navigator.sendBeacon("/api/metricas", JSON.stringify(payload));
  } catch {
    // Counting is never worth an error on someone's screen.
  }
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
