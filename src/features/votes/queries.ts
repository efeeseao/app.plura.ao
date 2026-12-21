import { type VoteState } from "@/features/votes/rules";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";
import { getCurrentUser } from "@/lib/session";

export interface VoteContext {
  /** Null when nobody is signed in. */
  viewerId: string | null;
  /** The viewer's vote on each project they voted on. */
  votes: Map<string, VoteState>;
  ownProjects: Set<string>;
}

/** Who is looking and how they voted on these projects, in one query for a whole list. */
export async function voteContext(projectIds: string[]): Promise<VoteContext> {
  const viewer = await getCurrentUser();
  if (!viewer || projectIds.length === 0) {
    return { viewerId: viewer?.id ?? null, votes: new Map(), ownProjects: new Set() };
  }
  const database = db();
  const [rows, projects] = await Promise.all([
    database.projectVote.findMany({
      where: { userId: viewer.id, projectId: { in: projectIds }, value: 1, valid: true },
      select: { projectId: true },
    }),
    database.project.findMany({
      where: {
        id: { in: projectIds },
        OR: [
          { ownerId: viewer.id },
          { credits: { some: { status: "accepted", userId: viewer.id } } },
        ],
      },
      select: { id: true },
    }),
  ]);
  return {
    viewerId: viewer.id,
    ownProjects: new Set(projects.map(({ id }) => id)),
    votes: new Map(rows.map((row) => [row.projectId, 1])),
  };
}

/** The people who most recently voted for a project, as their public profiles show them. */
export async function supportersOf(projectId: string, page: number) {
  const table = db().projectVote;
  const where = {
    projectId,
    value: 1,
    valid: true,
    user: { profile: { isNot: null }, hiddenAt: null },
  };
  const result = await paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: {
          user: { select: { name: true, image: true, profile: { select: { username: true } } } },
        },
        orderBy: [{ createdAt: "desc" }, { userId: "asc" }],
      }),
  );
  return {
    ...result,
    items: result.items.flatMap(({ user }) =>
      user.profile ? [{ name: user.name, image: user.image, username: user.profile.username }] : [],
    ),
  };
}
