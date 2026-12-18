import { describe, expect, it } from "vitest";

import { projectInterests, recommendProjects } from "./rules";

function project(id: string, mainCategory: string | null, secondaryCategories: string[] = []) {
  return { id, mainCategory, secondaryCategories };
}

describe("project recommendations", () => {
  it("uses the stronger signal when someone saves and supports the same project", () => {
    const saved = project("saved", "health", ["health", "education"]);
    const supported = project("supported", "education");
    const interests = projectInterests([saved], [saved, supported]);

    expect(interests.weights).toEqual(
      new Map([
        ["health", 2],
        ["education", 3],
      ]),
    );
    expect(interests.seen).toEqual(new Set(["saved", "supported"]));
  });

  it("ranks new projects by affinity and gives the main category more weight", () => {
    const saved = project("saved", "health");
    const supported = project("supported", "education");
    const latestFirst = [
      project("unrelated", "culture"),
      project("secondary-match", "culture", ["health", "education"]),
      project("main-match", "health"),
      saved,
    ];

    expect(
      recommendProjects(latestFirst, projectInterests([saved], [supported])).map(({ id }) => id),
    ).toEqual(["main-match", "secondary-match", "unrelated", "saved"]);
  });

  it("preserves the newest-first order for projects with the same affinity", () => {
    const latestFirst = [project("newer", "health"), project("older", "health")];

    expect(
      recommendProjects(latestFirst, projectInterests([], [project("supported", "health")])),
    ).toEqual(latestFirst);
    expect(recommendProjects(latestFirst, projectInterests([], []))).toEqual(latestFirst);
  });

  it("does not invent an affinity for projects without categories", () => {
    const interests = projectInterests([project("saved", null)], []);

    expect(interests.weights.size).toBe(0);
  });
});
