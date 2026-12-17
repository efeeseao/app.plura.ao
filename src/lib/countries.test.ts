import { describe, expect, it } from "vitest";

import { countryCodes, countryOptions, isCountryCode } from "@/lib/countries";

describe("countries", () => {
  it("has each code once and leaves Angola out", () => {
    expect(new Set(countryCodes).size).toBe(countryCodes.length);
    expect(isCountryCode("ao")).toBe(false);
    expect(isCountryCode("pt")).toBe(true);
  });

  it("names every country in Portuguese, never falling back to the code", () => {
    const options = countryOptions();

    expect(options.find((option) => option.code === "pt")?.name).toBe("Portugal");
    expect(options.find((option) => option.code === "de")?.name).toBe("Alemanha");
    expect(options.filter((option) => option.name === option.code.toUpperCase())).toEqual([]);
  });

  it("sorts by name, with accents in their place", () => {
    const names = countryOptions().map((option) => option.name);

    expect(names.indexOf("África do Sul")).toBeLessThan(names.indexOf("Albânia"));
  });
});
