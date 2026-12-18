interface ProjectCategories {
  id: string;
  mainCategory: string | null;
  secondaryCategories: readonly string[];
}

export function projectInterests(
  favorites: readonly ProjectCategories[],
  supports: readonly ProjectCategories[],
) {
  const weights = new Map<string, number>();
  const seen = new Set<string>();

  for (const [projects, weight] of [
    [favorites, 2],
    [supports, 1],
  ] as const) {
    for (const project of projects) {
      if (seen.has(project.id)) {
        continue;
      }
      seen.add(project.id);

      const categories = new Set([project.mainCategory, ...project.secondaryCategories]);
      for (const category of categories) {
        if (category) {
          weights.set(category, (weights.get(category) ?? 0) + weight);
        }
      }
    }
  }

  return { weights, seen };
}

export function recommendProjects<T extends ProjectCategories>(
  latestFirst: readonly T[],
  { weights, seen }: ReturnType<typeof projectInterests>,
): T[] {
  return latestFirst
    .map((project) => ({
      project,
      affinity: Math.max(
        project.mainCategory ? (weights.get(project.mainCategory) ?? 0) * 2 : 0,
        ...project.secondaryCategories.map((category) => weights.get(category) ?? 0),
      ),
    }))
    .sort(
      (a, b) =>
        Number(seen.has(a.project.id)) - Number(seen.has(b.project.id)) || b.affinity - a.affinity,
    )
    .map(({ project }) => project);
}
