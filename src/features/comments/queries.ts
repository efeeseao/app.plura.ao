import { isReadable } from "@/features/comments/rules";
import { formatLocale, type Locale } from "@/features/i18n/locale";
import { type BadgeKey, shownBadgeOf } from "@/lib/badges";
import { db } from "@/lib/db";
import { LIST_PAGE_SIZE, paginate } from "@/lib/pagination";

const fullDate = (locale: Locale) =>
  new Intl.DateTimeFormat(formatLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Luanda",
  });

const commentSelect = {
  id: true,
  body: true,
  status: true,
  score: true,
  authorId: true,
  editedAt: true,
  deletedAt: true,
  createdAt: true,
  author: {
    select: {
      name: true,
      image: true,
      profile: { select: { username: true, shownBadge: true } },
      badges: { select: { badgeKey: true } },
    },
  },
} as const;

/** A comment as the page shows it. Nothing here is private: it all goes to the browser. */
export interface CommentView {
  id: string;
  /** Empty when the comment is not readable. */
  body: string;
  /** "deleted" by its author, "hidden" by the team: a placeholder holds its replies. */
  state: "ok" | "deleted" | "hidden";
  author: {
    name: string;
    image: string | null;
    username: string | null;
    /** The badge the person shows beside their name, or null. */
    badge: BadgeKey | null;
  } | null;
  /** Written by the owner of the project or one of its credited creators. */
  byCreator: boolean;
  when: string;
  edited: boolean;
  score: number;
  /** Whether the person looking voted for it, and whether they wrote it. */
  voted: boolean;
  mine: boolean;
  replies: CommentView[];
}

/**
 * The conversation on a project: comments with the most votes first, each
 * with its replies in the order they were written. A comment nobody can read
 * stays only as a placeholder, and only while it has replies to hold.
 */
export async function listComments(
  projectId: string,
  viewerId: string | null,
  creatorIds: string[],
  page: number,
  targetId?: string,
  locale: Locale = "pt",
) {
  const date = fullDate(locale);
  const table = db().projectComment;
  const readable = { status: "visible", deletedAt: null };
  const where = { projectId, parentId: null, OR: [readable, { replies: { some: readable } }] };
  const orderBy = [{ score: "desc" }, { createdAt: "asc" }, { id: "asc" }] as const;
  if (targetId && /^[A-Za-z0-9_-]{1,64}$/.test(targetId)) {
    const target = await table.findFirst({
      where: { id: targetId, projectId },
      select: {
        id: true,
        score: true,
        createdAt: true,
        parent: { select: { id: true, score: true, createdAt: true } },
      },
    });
    if (target) {
      const thread = target.parent ?? target;
      const preceding = await table.count({
        where: {
          AND: [
            where,
            {
              OR: [
                { score: { gt: thread.score } },
                { score: thread.score, createdAt: { lt: thread.createdAt } },
                { score: thread.score, createdAt: thread.createdAt, id: { lt: thread.id } },
              ],
            },
          ],
        },
      });
      page = Math.floor(preceding / LIST_PAGE_SIZE) + 1;
    }
  }
  const result = await paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: {
          ...commentSelect,
          replies: {
            where: readable,
            select: commentSelect,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          },
        },
        orderBy: [...orderBy],
      }),
  );
  const rows = result.items;
  const ids = rows.flatMap((row) => [row.id, ...row.replies.map((reply) => reply.id)]);
  const voted = new Set(
    viewerId && ids.length > 0
      ? (
          await db().commentVote.findMany({
            where: { userId: viewerId, commentId: { in: ids } },
            select: { commentId: true },
          })
        ).map((vote) => vote.commentId)
      : [],
  );

  const view = (row: (typeof rows)[number]["replies"][number], replies: CommentView[]) => {
    const readable = isReadable(row);
    return {
      id: row.id,
      body: readable ? row.body : "",
      state: readable
        ? ("ok" as const)
        : row.deletedAt
          ? ("deleted" as const)
          : ("hidden" as const),
      author:
        readable && row.author
          ? {
              name: row.author.name,
              image: row.author.image,
              username: row.author.profile?.username ?? null,
              badge: shownBadgeOf(row.author),
            }
          : null,
      byCreator: readable && row.authorId !== null && creatorIds.includes(row.authorId),
      when: date.format(row.createdAt),
      edited: readable && row.editedAt !== null,
      score: readable ? row.score : 0,
      voted: voted.has(row.id),
      mine: viewerId !== null && row.authorId === viewerId,
      replies,
    };
  };

  return {
    ...result,
    items: rows.flatMap((row) => {
      const replies = row.replies.map((reply) => view(reply, []));
      return isReadable(row) || replies.length > 0 ? [view(row, replies)] : [];
    }),
  };
}

/** What someone wrote most recently on published projects, for their profile. */
export async function recentCommentsOf(userId: string, page: number, locale: Locale = "pt") {
  const date = fullDate(locale);
  const table = db().projectComment;
  const where = {
    authorId: userId,
    status: "visible",
    deletedAt: null,
    project: { status: "published", slug: { not: null } },
  };
  const result = await paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: {
          id: true,
          body: true,
          createdAt: true,
          project: { select: { name: true, slug: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      }),
  );
  return {
    ...result,
    items: result.items.map((row) => ({
      id: row.id,
      body: row.body,
      when: date.format(row.createdAt),
      project: row.project.name,
      slug: row.project.slug ?? "",
    })),
  };
}
