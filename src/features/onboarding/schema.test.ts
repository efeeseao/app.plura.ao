import { describe, expect, it } from "vitest";

import { onboardingSchema, stepSchemas } from "@/features/onboarding/schema";

const base = {
  profiles: ["student"],
  objectives: ["explore"],
  residence: "angola",
  province: "luanda",
  country: "",
  originProvince: "",
  foundUsBy: "friends",
};

const paths = (input: unknown) =>
  onboardingSchema.safeParse(input).error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("onboardingSchema", () => {
  it("accepts someone who lives in a province", () => {
    expect(onboardingSchema.parse(base)).toEqual({
      profiles: ["student"],
      objectives: ["explore"],
      residence: "angola",
      province: "luanda",
      country: undefined,
      originProvince: undefined,
      foundUsBy: "friends",
    });
  });

  it("accepts its own output, since the server checks what the browser already cleaned", () => {
    const cleaned = onboardingSchema.parse(base);

    expect(onboardingSchema.parse(cleaned)).toEqual(cleaned);
  });

  it("needs a province from someone who lives in Angola", () => {
    expect(paths({ ...base, province: "" })).toEqual(["province"]);
    expect(paths({ ...base, province: "lisboa" })).toEqual(["province"]);
  });

  it("lets someone in the diaspora leave the country and the origin empty", () => {
    const parsed = onboardingSchema.parse({ ...base, residence: "diaspora", province: "" });

    expect(parsed.country).toBeUndefined();
    expect(parsed.originProvince).toBeUndefined();
  });

  it("keeps the country and the origin of someone in the diaspora, and drops the province", () => {
    const parsed = onboardingSchema.parse({
      ...base,
      residence: "diaspora",
      country: "pt",
      originProvince: "huambo",
    });

    expect(parsed).toMatchObject({ country: "pt", originProvince: "huambo", province: undefined });
  });

  it("drops diaspora answers left behind by someone who then chose Angola", () => {
    const parsed = onboardingSchema.parse({ ...base, country: "pt", originProvince: "huambo" });

    expect(parsed).toMatchObject({
      province: "luanda",
      country: undefined,
      originProvince: undefined,
    });
  });

  it("rejects a country that is not on the list, Angola included", () => {
    expect(paths({ ...base, residence: "diaspora", country: "xx" })).toEqual(["country"]);
    expect(paths({ ...base, residence: "diaspora", country: "ao" })).toEqual(["country"]);
  });

  it("takes one or two profiles, never none, three or the same twice", () => {
    expect(paths({ ...base, profiles: [] })).toEqual(["profiles"]);
    expect(paths({ ...base, profiles: ["student", "founder", "investor"] })).toEqual(["profiles"]);
    expect(paths({ ...base, profiles: ["student", "student"] })).toEqual(["profiles"]);
    expect(paths({ ...base, profiles: ["company", "institution"] })).toEqual([]);
  });

  it("rejects an answer that is not one of the options", () => {
    expect(paths({ ...base, foundUsBy: "billboard" })).toEqual(["foundUsBy"]);
  });
});

describe("stepSchemas", () => {
  it("asks for the province on the place step, while later steps are still empty", () => {
    const untouched = { province: "", country: "", originProvince: "" };
    const issues = stepSchemas[2].safeParse({ ...untouched, residence: "angola" }).error?.issues;

    expect(issues?.map((issue) => issue.path.join("."))).toEqual(["province"]);
  });

  it("has one step for each group of questions and covers every field", () => {
    const covered = stepSchemas.flatMap((step) => Object.keys(step.shape));

    expect(covered.sort()).toEqual(Object.keys(onboardingSchema.in.shape).sort());
  });
});
