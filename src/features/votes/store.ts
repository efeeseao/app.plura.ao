import { milestonesEarned, projectSupported } from "@/features/notifications/events";
import { awardMilestones } from "@/features/ranking/store";
import { tally, voteRefusal, type VoteState } from "@/features/votes/rules";
import { db, patientTransaction } from "@/lib/db";
import type { ProjectBadgeKey } from "@/lib/project-badges";

export type VoteResult =
  { ok: true; score: number; vote: VoteState } | { ok: false; error: string };

/**
 * Records or withdraws one person's support, then recounts the
 * project's totals from the votes themselves, in one transaction. The rules
 * are checked here, on the server, whatever the page showed.
 */
export async function applyVote(
  userId: string,
  projectId: string,
  value: VoteState,
): Promise<VoteResult> {
  let reached: ProjectBadgeKey[] = [];
  const result = await db().$transaction(async (tx): Promise<VoteResult> => {
    const project = await tx.project.findUnique({
      where: { id: projectId },
      select: {
        status: true,
        ownerId: true,
        credits: { where: { status: "accepted" }, select: { userId: true } },
      },
    });
    const refusal = voteRefusal(
      project && { ...project, creditedIds: project.credits.map((credit) => credit.userId) },
      userId,
    );
    if (refusal) {
      return { ok: false, error: refusal };
    }

    const key = { projectId_userId: { projectId, userId } };
    if (value === 0) {
      await tx.projectVote.deleteMany({ where: { projectId, userId, value: 1, valid: true } });
    } else {
      const support = await tx.projectVote.upsert({
        where: key,
        create: { projectId, userId, value },
        // A vote the team invalidated stays invalid when its author changes it.
        update: { value },
        select: { valid: true },
      });
      if (!support.valid) {
        return { ok: false, error: "Este apoio foi invalidado pela equipa." };
      }
    }
    const totals = await recount(tx, projectId);
    if (value === 1) {
      reached = await awardMilestones(tx, projectId, totals.upvotes);
    }
    return { ok: true, score: totals.score, vote: value };
  }, patientTransaction);
  if (result.ok && value === 1) {
    await projectSupported(projectId);
    await milestonesEarned(projectId, reached);
  }
  return result;
}

type Client = Pick<ReturnType<typeof db>, "projectVote" | "project">;

/** Sets a project's totals to what its votes add up to. */
export async function recount(client: Client, projectId: string) {
  const votes = await client.projectVote.findMany({
    where: { projectId },
    select: { value: true, valid: true },
  });
  const totals = tally(votes);
  await client.project.update({ where: { id: projectId }, data: totals });
  return totals;
}
