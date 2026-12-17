import { describe, expect, it } from "vitest";

import { isDark, isTheme, THEME_KEY, themeScript } from "@/features/theme/theme";

describe("isTheme", () => {
  it("accepts the three choices and nothing else", () => {
    expect(["system", "light", "dark"].every(isTheme)).toBe(true);
    expect([null, undefined, "", "Dark", "auto", 1].some(isTheme)).toBe(false);
  });
});

describe("isDark", () => {
  it("follows the choice when there is one", () => {
    expect(isDark("dark", false)).toBe(true);
    expect(isDark("light", true)).toBe(false);
  });
  it("follows the device otherwise", () => {
    expect(isDark("system", true)).toBe(true);
    expect(isDark("system", false)).toBe(false);
  });
});

describe("themeScript", () => {
  const run = (stored: string | null, systemDark: boolean, broken = false) => {
    const classes = new Set<string>();
    const scope = {
      localStorage: {
        getItem: (key: string) => {
          if (broken) {
            throw new Error("no storage");
          }
          return key === THEME_KEY ? stored : null;
        },
      },
      matchMedia: () => ({ matches: systemDark }),
      document: {
        documentElement: {
          classList: {
            toggle: (name: string, on: boolean) => {
              if (on) {
                classes.add(name);
              } else {
                classes.delete(name);
              }
            },
          },
        },
      },
    };
    // The same text the page runs, against a stand-in for the browser.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call -- the script under test is a string
    new Function("localStorage", "matchMedia", "document", themeScript)(
      scope.localStorage,
      scope.matchMedia,
      scope.document,
    );
    return classes.has("dark");
  };

  it("applies the stored choice whatever the device prefers", () => {
    expect(run("dark", false)).toBe(true);
    expect(run("light", true)).toBe(false);
  });
  it("follows the device with no choice, with system, or with a value it does not know", () => {
    expect(run(null, true)).toBe(true);
    expect(run(null, false)).toBe(false);
    expect(run("system", true)).toBe(true);
    expect(run("purple", false)).toBe(false);
  });
  it("leaves the page light when the browser keeps storage away", () => {
    expect(run(null, true, true)).toBe(false);
  });
});
