import "server-only";

import { linkFields, linkHost, linkKeysOf, sharesLink } from "@/features/projects/links";
import { db } from "@/lib/db";

/** Another project that shares a link with the one being looked at. */
export interface SimilarProject {
  id: string;
  name: string;
  slug: string | null;
  status: string;
  /** Whether it belongs to the same person. */
  own: boolean;
}

/**
 * Whose projects count. The owner is only told about public pages, which
 * anyone can see. The team also sees what is waiting, where the same
 * project sent twice shows first.
 */
const statusesFor = {
  owner: ["published"],
  team: ["published", "in-review", "changes-requested"],
} as const;

/**
 * Other projects that share a link with these. A warning for a person to
 * judge, never a refusal: two projects can honestly share a link.
 */
export async function similarProjects(
  project: { id: string; ownerId: string },
  urls: readonly (string | null | undefined)[],
  audience: keyof typeof statusesFor,
): Promise<SimilarProject[]> {
  if (linkKeysOf(urls).length === 0) {
    return [];
  }
  const hosts = [
    ...new Set(urls.flatMap((url) => (url ? [linkHost(url)] : [])).filter((host) => host !== null)),
  ];
  // The database narrows by site, in any of the link fields. Which links are
  // really the same destination is decided here, by the same rule the tests cover.
  const candidates = await db().project.findMany({
    where: {
      id: { not: project.id },
      status: { in: [...statusesFor[audience]] },
      OR: hosts.flatMap((host) =>
        linkFields.map((field) => ({ [field]: { contains: host, mode: "insensitive" as const } })),
      ),
    },
    orderBy: { createdAt: "asc" },
    take: 60,
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      ownerId: true,
      mainUrl: true,
      storeUrl: true,
      sourceUrl: true,
      demoUrl: true,
      docsUrl: true,
      otherUrl: true,
    },
  });
  return candidates
    .filter((candidate) =>
      sharesLink(
        urls,
        linkFields.map((field) => candidate[field]),
      ),
    )
    .slice(0, 5)
    .map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      slug: candidate.slug,
      status: candidate.status,
      own: candidate.ownerId === project.ownerId,
    }));
}
