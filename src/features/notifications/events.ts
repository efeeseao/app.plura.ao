import "server-only";

import { commentHref } from "@/features/comments/rules";
import { commentText, reportText, voteText } from "@/features/notifications/rules";
import { notify, notifyGrouped, staffIds } from "@/features/notifications/store";
import { db } from "@/lib/db";
import { projectBadgeCatalog, type ProjectBadgeKey } from "@/lib/project-badges";

/** Someone commented on a project or answered a comment. */
export async function commentPosted(
  recipients: { userId: string; kind: "comment" | "reply" }[],
  comment: { id: string; from: string; project: { name: string; slug: string } },
) {
  for (const recipient of recipients) {
    await notify([recipient.userId], {
      kind: recipient.kind,
      text: commentText(recipient.kind, comment.from, comment.project.name),
      href: commentHref(comment.project.slug, comment.id),
    });
  }
}

/** A project got a vote in favour. Its owner is told, once for however many arrive unread. */
export async function projectSupported(projectId: string) {
  try {
    const project = await db().project.findUnique({
      where: { id: projectId },
      select: { ownerId: true, name: true, slug: true },
    });
    if (!project?.slug) {
      return;
    }
    const { name } = project;
    await notifyGrouped([project.ownerId], {
      kind: "vote",
      groupKey: `vote:${projectId}`,
      href: `/projectos/${project.slug}`,
      countSince: (since) =>
        db().projectVote.count({
          where: { projectId, value: 1, valid: true, createdAt: { gte: since } },
        }),
      text: (count) => voteText(count, name),
    });
  } catch (error) {
    console.error("Could not notify about a vote", error);
  }
}

/** Someone was invited to be credited as a creator. */
export async function creditInvited(userId: string, from: string, project: string) {
  await notify([userId], {
    kind: "credit",
    text: `${from} convidou-o para ser creditado como criador de ${project}.`,
    href: "/projectos/meus",
  });
}

/** The person invited accepted or declined. The project's owner is told. */
export async function creditAnswered(creditId: string, accepted: boolean) {
  try {
    const credit = await db().projectCredit.findUnique({
      where: { id: creditId },
      select: {
        user: { select: { name: true } },
        project: { select: { id: true, ownerId: true, name: true } },
      },
    });
    if (!credit) {
      return;
    }
    await notify([credit.project.ownerId], {
      kind: "credit",
      text: `${credit.user.name} ${accepted ? "aceitou" : "recusou"} o crédito de criador em ${credit.project.name || "um projecto"}.`,
      href: `/publicar/${credit.project.id}`,
    });
  } catch (error) {
    console.error("Could not notify about a credit", error);
  }
}

/** The team decided something about a person's project, comment or account. */
export async function teamDecided(userId: string, text: string, href: string) {
  await notify([userId], { kind: "team", text, href });
}

/** A project is waiting for the team. */
export async function projectQueued(project: { name: string }, sentBy: string) {
  try {
    await notify(await staffIds(sentBy), {
      kind: "queue",
      text: `O projecto ${project.name} entrou na fila de revisão.`,
      href: "/admin/revisao",
    });
  } catch (error) {
    console.error("Could not notify the team about the queue", error);
  }
}

/** A comment was reported. The team is told, once per comment while unread. */
export async function commentReported(commentId: string, projectName: string, reportedBy: string) {
  try {
    await notifyGrouped(await staffIds(reportedBy), {
      kind: "report",
      groupKey: `report:${commentId}`,
      href: "/admin/comentarios",
      countSince: () => db().commentReport.count({ where: { commentId, resolvedAt: null } }),
      text: (count) => reportText(count, projectName),
    });
  } catch (error) {
    console.error("Could not notify the team about a report", error);
  }
}

/** A project earned a badge. Its owner is told, with the week when there is one. */
export async function projectBadgeEarned(
  ownerId: string,
  award: { badgeKey: ProjectBadgeKey; project: string; slug: string | null; period: string | null },
) {
  const { name } = projectBadgeCatalog[award.badgeKey];
  await notify([ownerId], {
    kind: "badge",
    text: `O projecto ${award.project} ganhou o distintivo "${name}".`,
    href: award.slug ? `/projectos/${award.slug}#conquistas` : "/projectos/meus",
  });
}

/** A vote took a project past one or more support marks. */
export async function milestonesEarned(projectId: string, badgeKeys: ProjectBadgeKey[]) {
  if (badgeKeys.length === 0) {
    return;
  }
  try {
    const project = await db().project.findUnique({
      where: { id: projectId },
      select: { ownerId: true, name: true, slug: true },
    });
    if (!project) {
      return;
    }
    for (const badgeKey of badgeKeys) {
      await projectBadgeEarned(project.ownerId, {
        badgeKey,
        project: project.name,
        slug: project.slug,
        period: null,
      });
    }
  } catch (error) {
    console.error("Could not notify about a support badge", error);
  }
}

/** A project or a profile was reported. The team is told, once per target while unread. */
export async function targetReported(
  targetType: "project" | "profile",
  targetId: string,
  label: string,
  reportedBy: string,
) {
  try {
    const what = targetType === "project" ? `O projecto ${label}` : `O perfil de ${label}`;
    await notifyGrouped(await staffIds(reportedBy), {
      kind: "report",
      groupKey: `report:${targetType}:${targetId}`,
      href: "/admin/denuncias",
      countSince: () => db().report.count({ where: { targetType, targetId, resolvedAt: null } }),
      text: (count) =>
        count === 1 ? `${what} foi denunciado.` : `${what} foi denunciado ${count} vezes.`,
    });
  } catch (error) {
    console.error("Could not notify the team about a report", error);
  }
}

/** An owner sent changes to a published project for review. */
export async function revisionQueued(project: { name: string }, sentBy: string) {
  try {
    await notify(await staffIds(sentBy), {
      kind: "queue",
      text: `Há uma proposta de alteração ao projecto ${project.name}.`,
      href: "/admin/revisao",
    });
  } catch (error) {
    console.error("Could not notify the team about a proposal", error);
  }
}

/** An owner sent an announcement for review. */
export async function announcementQueued(project: { name: string }, sentBy: string) {
  try {
    await notify(await staffIds(sentBy), {
      kind: "queue",
      text: `O projecto ${project.name} enviou um anúncio para revisão.`,
      href: "/admin/anuncios",
    });
  } catch (error) {
    console.error("Could not notify the team about an announcement", error);
  }
}

/** An owner asked for a project to be featured: the team has a request to answer. */
export async function featureRequested(project: { name: string }, sentBy: string) {
  try {
    await notify(await staffIds(sentBy), {
      kind: "queue",
      text: `O projecto ${project.name} pediu um destaque.`,
      href: "/admin/destaques",
    });
  } catch (error) {
    console.error("Could not notify the team about a feature request", error);
  }
}

/**
 * An announcement went public: the people who support the project are told.
 * Only those whose vote in favour still counts, and never the owner.
 */
export async function announcementPublished(announcement: {
  title: string;
  project: { id: string; name: string; slug: string | null; ownerId: string };
}) {
  try {
    const { project } = announcement;
    const supporters = await db().projectVote.findMany({
      where: {
        projectId: project.id,
        value: 1,
        valid: true,
        userId: { not: project.ownerId },
        user: { bannedAt: null },
      },
      select: { userId: true },
      take: 5000,
    });
    const href = project.slug ? `/projectos/${project.slug}#anuncios` : "/anuncios";
    await notify(
      supporters.map((vote) => vote.userId),
      {
        kind: "announcement",
        text: `${project.name}, que você apoia, anunciou: ${announcement.title}`,
        href,
      },
    );
    // The people who saved it and do not support it: nobody is told twice.
    const told = new Set(supporters.map((vote) => vote.userId));
    const savers = await db().favorite.findMany({
      where: { projectId: project.id, userId: { not: project.ownerId }, user: { bannedAt: null } },
      select: { userId: true },
      take: 5000,
    });
    await notify(
      savers.map((favorite) => favorite.userId).filter((userId) => !told.has(userId)),
      {
        kind: "announcement",
        text: `${project.name}, que você guardou, anunciou: ${announcement.title}`,
        href,
      },
    );
  } catch (error) {
    console.error("Could not notify supporters about an announcement", error);
  }
}
