import { describe, expect, it } from "vitest";

import {
  changedLabels,
  diffMaterial,
  hasChanges,
  isEditable,
  type MaterialValues,
  readChanges,
} from "@/features/revisions/rules";

const published: MaterialValues = {
  name: "Kitanda",
  tagline: "Compras do bairro",
  description: "Uma loja.",
  mainCategory: "commerce",
  secondaryCategories: ["logistics"],
  mainUrl: "https://kitanda.example",
  storeUrl: null,
  sourceUrl: null,
  demoUrl: null,
  docsUrl: null,
  otherUrl: null,
  videoUrl: null,
};

describe("diffMaterial", () => {
  it("finds nothing when nothing changed", () => {
    const changes = diffMaterial(published, { ...published, secondaryCategories: ["logistics"] });
    expect(changes).toEqual({});
    expect(hasChanges(changes)).toBe(false);
  });

  it("keeps only the fields that differ, with the proposed value", () => {
    const changes = diffMaterial(published, {
      ...published,
      name: "Kitanda Fácil",
      storeUrl: "https://store.example/kitanda",
      secondaryCategories: ["logistics", "finance"],
    });
    expect(changes).toEqual({
      name: "Kitanda Fácil",
      storeUrl: "https://store.example/kitanda",
      secondaryCategories: ["logistics", "finance"],
    });
  });

  it("sees a link being removed", () => {
    expect(diffMaterial(published, { ...published, mainUrl: null })).toEqual({ mainUrl: null });
  });

  it("treats a change of order in the categories as a change", () => {
    const two = { ...published, secondaryCategories: ["a", "b"] };
    expect(diffMaterial(two, { ...two, secondaryCategories: ["b", "a"] })).toEqual({
      secondaryCategories: ["b", "a"],
    });
  });
});

describe("readChanges", () => {
  it("reads back what was stored", () => {
    expect(readChanges({ name: "Novo", mainUrl: null })).toEqual({ name: "Novo", mainUrl: null });
  });

  it("drops anything that is not a proposal for material fields", () => {
    expect(readChanges({ name: "Novo", status: "published" })).toEqual({});
    expect(readChanges({ score: 99 })).toEqual({});
    expect(readChanges("x")).toEqual({});
    expect(readChanges(null)).toEqual({});
  });
});

describe("labels and states", () => {
  it("lists the touched fields in the order of the form", () => {
    expect(changedLabels({ mainUrl: null, name: "x" })).toBe("Nome, Link principal");
  });

  it("lets the owner work on a draft or a returned proposal, not on one being reviewed", () => {
    expect(isEditable("draft")).toBe(true);
    expect(isEditable("rejected")).toBe(true);
    expect(isEditable("pending")).toBe(false);
  });
});
