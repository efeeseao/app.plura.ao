"use client";

import { useCallback, useSyncExternalStore } from "react";

import { isDark, isTheme, type Theme, THEME_KEY } from "@/features/theme/theme";

const QUERY = "(prefers-color-scheme: dark)";
// Tells the hooks of this same page that the choice changed: the browser's own event only reaches other tabs.
const CHANGED = "plura-tema-mudou";

function stored(): Theme {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return isTheme(value) ? value : "system";
  } catch {
    return "system";
  }
}

/** Puts the choice on the page. Colours change at once, without animating every element on the way. */
function apply(theme: Theme) {
  const root = document.documentElement;
  const dark = isDark(theme, matchMedia(QUERY).matches);
  if (root.classList.contains("dark") === dark) {
    return;
  }
  root.classList.add("theme-switching");
  root.classList.toggle("dark", dark);
  // Read once so the browser settles the new colours before transitions come back.
  root.getBoundingClientRect();
  requestAnimationFrame(() => {
    root.classList.remove("theme-switching");
  });
}

function subscribe(notify: () => void): () => void {
  const changed = () => {
    apply(stored());
    notify();
  };
  const media = matchMedia(QUERY);
  window.addEventListener("storage", changed);
  window.addEventListener(CHANGED, changed);
  media.addEventListener("change", changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener(CHANGED, changed);
    media.removeEventListener("change", changed);
  };
}

/**
 * The person's choice of theme and whether the page is dark now. On the
 * server, and until the page comes alive, it answers "system" and light.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, stored, () => "system" as const);
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
  const setTheme = useCallback((next: Theme) => {
    try {
      if (next === "system") {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, next);
      }
    } catch {
      // Without storage the choice still holds for this page.
    }
    apply(next);
    window.dispatchEvent(new Event(CHANGED));
  }, []);
  return { theme, dark, setTheme };
}
