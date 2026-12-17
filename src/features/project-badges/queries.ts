import "server-only";

import { db } from "@/lib/db";
import { type ProjectBadgeAward, projectBadgeKeySchema } from "@/lib/project-badges";

export interface PendingCelebration {
  id: string;
  award: ProjectBadgeAward;
  /** The project's page, at its achievements. */
  href: string;
}

/** How many celebrations one visit shows at most. The rest wait for the next one. */
const MAX_AT_ONCE = 3;

/**
 * The badges a person's projects earned and that they have not seen
 * celebrated yet, oldest first. Only public projects: nothing is celebrated
 * for a page nobody can open.
 */
export async function pendingCelebrations(ownerId: string): Promise<PendingCelebration[]> {
  const rows = await db().projectBadge.findMany({
    where: {
      celebratedAt: null,
      project: { ownerId, status: "published", slug: { not: null } },
    },
    orderBy: { awardedAt: "asc" },
    take: MAX_AT_ONCE,
    select: {
      id: true,
      badgeKey: true,
      period: true,
      rank: true,
      project: { select: { name: true, logoUrl: true, slug: true } },
    },
  });
  return rows.flatMap((row) => {
    const key = projectBadgeKeySchema.safeParse(row.badgeKey).data;
    return key && row.project.slug
      ? [
          {
            id: row.id,
            award: {
              key,
              period: row.period === "" ? null : row.period,
              rank: row.rank,
              project: { name: row.project.name, logoUrl: row.project.logoUrl },
            },
            href: `/projectos/${row.project.slug}#conquistas`,
          },
        ]
      : [];
  });
}
