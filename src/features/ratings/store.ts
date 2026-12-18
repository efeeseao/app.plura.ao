import "server-only";

import {
  emptyRating,
  ratingCommentsAnchor,
  ratingRefusal,
  type RatingSummary,
  type Stars,
} from "@/features/ratings/rules";
import { Prisma } from "@/generated/prisma/client";
import { db, patientTransaction } from "@/lib/db";
import { paginate } from "@/lib/pagination";

type RatingClient = Pick<ReturnType<typeof db>, "$queryRaw">;

export async function projectRatings(projectIds: string[], client: RatingClient = db()) {
  const ids = [...new Set(projectIds)];
  if (ids.length === 0) {
    return new Map<string, RatingSummary>();
  }
  const rows = await client.$queryRaw<(RatingSummary & { projectId: string })[]>`
    SELECT rating."projectId", AVG(rating."stars")::double precision AS "average",
           COUNT(*)::integer AS "count"
    FROM "project_rating" AS rating
    JOIN "project" AS project ON project."id" = rating."projectId"
    JOIN "user" AS member ON member."id" = rating."userId"
    WHERE rating."projectId" IN (${Prisma.join(ids)})
      AND project."status" = 'published'
      AND member."hiddenAt" IS NULL AND member."bannedAt" IS NULL
      AND project."ownerId" <> rating."userId"
      AND NOT EXISTS (
        SELECT 1 FROM "project_credit" AS credit
        WHERE credit."projectId" = rating."projectId" AND credit."userId" = rating."userId"
          AND credit."status" = 'accepted'
      )
    GROUP BY rating."projectId"
  `;
  return new Map(rows.map(({ projectId, average, count }) => [projectId, { average, count }]));
}

export async function readRating(projectId: string, viewerId?: string) {
  const client = db();
  const [ratings, own] = await Promise.all([
    projectRatings([projectId], client),
    viewerId
      ? client.projectRating.findUnique({
          where: { projectId_userId: { projectId, userId: viewerId } },
          select: { stars: true, comment: true },
        })
      : null,
  ]);
  return { summary: ratings.get(projectId) ?? emptyRating, own };
}

export function readRatingComments(projectId: string, ownerId: string, page: number) {
  const table = db().projectRating;
  const where = { projectId, project: { ownerId }, comment: { not: null } };
  return paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: { userId: true, comment: true, stars: true },
        orderBy: [{ updatedAt: "desc" }, { userId: "asc" }],
      }),
  );
}

type RatingResult = { ok: true; summary: RatingSummary } | { ok: false; error: string };

export async function applyRating(
  userId: string,
  projectId: string,
  stars: Stars | null,
  comment?: string,
): Promise<RatingResult> {
  return db().$transaction(async (tx): Promise<RatingResult> => {
    const project = await tx.project.findUnique({
      where: { id: projectId },
      select: {
        status: true,
        ownerId: true,
        name: true,
        slug: true,
        credits: { where: { status: "accepted" }, select: { userId: true } },
      },
    });
    const refusal = ratingRefusal(project, userId);
    if (refusal || !project) {
      return { ok: false, error: refusal ?? "Este projecto não está publicado." };
    }

    // Lock the rating even before its first insert so duplicate submissions notify only once.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`project-rating:${projectId}`}), hashtext(${userId}))`;
    if (stars === null) {
      await tx.projectRating.deleteMany({ where: { projectId, userId } });
    } else {
      const key = { projectId_userId: { projectId, userId } };
      const previous = comment
        ? await tx.projectRating.findUnique({ where: key, select: { comment: true } })
        : null;
      const text = comment === undefined ? undefined : comment || null;
      await tx.projectRating.upsert({
        where: key,
        create: { projectId, userId, stars, comment: text },
        update: { stars, comment: text },
      });
      if (text && previous?.comment !== text && project.slug) {
        await tx.notification.create({
          data: {
            userId: project.ownerId,
            kind: "rating-comment",
            text: `O projecto ${project.name} recebeu um comentário numa avaliação.`,
            href: `/projectos/${project.slug}#${ratingCommentsAnchor}`,
          },
        });
      }
    }

    const ratings = await projectRatings([projectId], tx);
    return { ok: true, summary: ratings.get(projectId) ?? emptyRating };
  }, patientTransaction);
}
