/** What a person can choose. "system" follows the device, and is what holds until they choose. */
export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

/** Where the choice is kept, in this browser. */
export const THEME_KEY = "plura-tema";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (themes as readonly string[]).includes(value);
}

/** Whether a choice comes out dark, given what the device prefers. */
export function isDark(theme: Theme, systemDark: boolean): boolean {
  return theme === "dark" || (theme === "system" && systemDark);
}

/**
 * Runs before the page is painted, so that nobody who chose the dark theme
 * sees a flash of the light one. Kept to the bare minimum, in plain script,
 * because it is sent with every page.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
