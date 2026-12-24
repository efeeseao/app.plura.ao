"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { record } from "@/features/admin/audit";
import { reasonSchema, roleLabel, roleSchema, sanctionRefusal } from "@/features/admin/rules";
import { contentSummary, hideContentOf, showContentOf } from "@/features/admin/sanctions";
import { ANNOUNCEMENT_REVIEW_KEY, MAINTENANCE_KEY, REVIEW_KEY } from "@/features/admin/settings";
import { isUniqueViolation, publication } from "@/features/announcements/store";
import { teamNoticeEmail } from "@/features/auth/emails";
import { confirmStaffSession } from "@/features/auth/staff-mfa";
import { excerpt } from "@/features/comments/rules";
import { recountComments, removeComment } from "@/features/comments/store";
import { featurePeriodSchema, featureState, isOpen } from "@/features/featured/rules";
import { inviteEmail, launchEmail } from "@/features/launch/emails";
import { fromLuandaInput, isBeforeLaunch, luandaLabel, OPEN_NOW } from "@/features/launch/rules";
import { INVITES_AT_ONCE, parseAddresses } from "@/features/launch/schema";
import { LAUNCH_KEY, launchDate } from "@/features/launch/settings";
import {
  announcementPublished,
  projectBadgeEarned,
  teamDecided,
} from "@/features/notifications/events";
import { checkedProjectDetails } from "@/features/projects/freshness";
import { endOfDay, startOfDay } from "@/features/promotions/rules";
import { awardPioneers } from "@/features/ranking/store";
import { monthKeyOf } from "@/features/ranking/week";
import { type ReportTarget, reportTargets } from "@/features/reports/rules";
import { changedLabels, hasChanges, readChanges } from "@/features/revisions/rules";
import { applyRevision } from "@/features/revisions/store";
import { recount } from "@/features/votes/store";
import { manualBadges, profileVerification } from "@/lib/badges";
import { db, patientTransaction } from "@/lib/db";
import { EMAIL_BATCH, sendEmail, sendEmails } from "@/lib/email";
import { env } from "@/lib/env";
import { type CurrentUser, getCurrentUser } from "@/lib/session";

/** What a form in the administration area gets back. */
export interface AdminState {
  error?: string;
  done?: string;
}

const NOT_ALLOWED = "Não tem permissão para esta acção.";
const FAILED = "Não foi possível concluir. Tente outra vez.";
const idSchema = z.string().min(1).max(64);

/**
 * The member of the team making the request, checked again on every action:
 * what the page showed proves nothing.
 */
async function staff(minimum: "moderator" | "admin"): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (user?.role === "admin" || (minimum === "moderator" && user?.role === "moderator")) {
    return user;
  }
  return null;
}

function reasonOf(form: FormData): { reason: string } | { error: string } {
  const parsed = reasonSchema.safeParse(form.get("reason"));
  return parsed.success
    ? { reason: parsed.data }
    : { error: parsed.error.issues[0]?.message ?? FAILED };
}

const idOf = (form: FormData, field = "id") => idSchema.safeParse(form.get(field)).data;

/** Tells the person. A failed email never undoes a decision that is already recorded. */
async function tell(
  user: { id: string; email: string; name: string } | null | undefined,
  notice: { subject: string; message: string; reason?: string; path?: string; silent?: boolean },
) {
  if (!user) {
    return;
  }
  // Behind the bell too, unless the account can no longer sign in to see it.
  if (!notice.silent) {
    await teamDecided(user.id, `${notice.subject}.`, notice.path ?? "/notificacoes");
  }
  const url = notice.path ? `${env().BETTER_AUTH_URL}${notice.path}` : undefined;
  await sendEmail(teamNoticeEmail(user, { ...notice, url })).catch((error: unknown) => {
    console.error("Could not send a notice from the team", error);
  });
}

async function run(label: string, work: () => Promise<AdminState>): Promise<AdminState> {
  try {
    const state = await work();
    if (!state.error) {
      refresh();
    }
    return state;
  } catch (error) {
    console.error(`Administration: could not ${label}`, error);
    return { error: FAILED };
  }
}

// ---------------------------------------------------------------- projects

const reviewOutcomes = {
  approve: { status: "published", action: "project.approved" },
  changes: { status: "changes-requested", action: "project.changes-requested" },
  reject: { status: "rejected", action: "project.rejected" },
} as const;

/** Decides a project that is waiting in the queue. Sending it back always takes a reason. */
export async function reviewProject(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("moderator");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const decision = z.enum(["approve", "changes", "reject"]).safeParse(form.get("decision")).data;
  const version = z.iso.datetime().safeParse(form.get("version")).data;
  if (!id || !decision || !version) {
    return { error: FAILED };
  }
  const outcome = reviewOutcomes[decision];
  const given = decision === "approve" ? { reason: undefined } : reasonOf(form);
  if ("error" in given) {
    return { error: given.error };
  }

  return run("review a project", async () => {
    const project = await db().$transaction(async (tx) => {
      const found = await tx.project.findFirst({
        where: { id, status: "in-review", updatedAt: new Date(version) },
        select: {
          id: true,
          name: true,
          slug: true,
          publishedAt: true,
          owner: { select: { id: true, email: true, name: true } },
        },
      });
      if (!found) {
        return null;
      }
      const { count } = await tx.project.updateMany({
        where: { id, status: "in-review", updatedAt: new Date(version) },
        data: {
          status: outcome.status,
          reviewNote: given.reason ?? null,
          // The first approval dates the project. A later one never moves it.
          ...(decision === "approve" && {
            publishedAt: found.publishedAt ?? new Date(),
            ...checkedProjectDetails(),
          }),
        },
      });
      if (count === 0) {
        return null;
      }
      await record(tx, actor, {
        action: outcome.action,
        targetType: "project",
        targetId: id,
        targetLabel: found.name,
        reason: given.reason,
      });
      return found;
    }, patientTransaction);
    if (!project) {
      return {
        error: "O projecto mudou desde que abriu a página. Actualize a fila antes de decidir.",
      };
    }
    if (decision === "approve") {
      await awardPioneers();
    }

    const messages = {
      approve: {
        subject: `O projecto ${project.name} está publicado`,
        message: `A equipa da Plura reviu o projecto ${project.name} e ele está agora público.`,
        path: `/projectos/${project.slug ?? ""}`,
      },
      changes: {
        subject: `Alterações pedidas ao projecto ${project.name}`,
        message: `A equipa da Plura reviu o projecto ${project.name} e pede algumas alterações antes de o publicar. Corrija e envie outra vez.`,
        path: "/projectos/meus",
      },
      reject: {
        subject: `O projecto ${project.name} não foi aceite`,
        message: `A equipa da Plura reviu o projecto ${project.name} e não o aceitou. Pode corrigir e enviar outra vez.`,
        path: "/projectos/meus",
      },
    };
    await tell(project.owner, { ...messages[decision], reason: given.reason });
    return { done: "Decisão registada." };
  });
}

/** Takes a published project out of public view. Its owner still sees it, with the reason. */
export async function hideProject(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const given = reasonOf(form);
  if (!id) {
    return { error: FAILED };
  }
  if ("error" in given) {
    return { error: given.error };
  }
  return run("hide a project", async () => {
    const project = await db().$transaction(async (tx) => {
      const found = await tx.project.findFirst({
        where: { id, status: "published" },
        select: { name: true, owner: { select: { id: true, email: true, name: true } } },
      });
      if (!found) {
        return null;
      }
      // Votes, comments and dates stay as they are: hiding rewrites no ranking.
      await tx.project.update({
        where: { id },
        data: { status: "hidden", reviewNote: given.reason, hiddenWithOwner: false },
      });
      await closeReports(tx, "project", id);
      await record(tx, actor, {
        action: "project.hidden",
        targetType: "project",
        targetId: id,
        targetLabel: found.name,
        reason: given.reason,
      });
      return found;
    }, patientTransaction);
    if (!project) {
      return { error: "Este projecto já não está publicado." };
    }
    await tell(project.owner, {
      subject: `O projecto ${project.name} foi ocultado`,
      message: `A equipa da Plura ocultou o projecto ${project.name}. O público deixou de o ver; você continua a vê-lo em "Os meus projectos".`,
      reason: given.reason,
      path: "/projectos/meus",
    });
    return { done: "Projecto ocultado." };
  });
}

/** Puts a hidden project back where it was. */
export async function restoreProject(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  if (!id) {
    return { error: FAILED };
  }
  return run("restore a project", async () => {
    const project = await db().$transaction(async (tx) => {
      const found = await tx.project.findFirst({
        where: { id, status: "hidden" },
        select: {
          name: true,
          slug: true,
          owner: { select: { id: true, email: true, name: true, hiddenAt: true } },
        },
      });
      if (!found) {
        return null;
      }
      // A hidden account has nothing in public: the account comes back first.
      if (found.owner.hiddenAt) {
        return "owner-hidden" as const;
      }
      await tx.project.update({
        where: { id },
        data: { status: "published", reviewNote: null, hiddenWithOwner: false },
      });
      await record(tx, actor, {
        action: "project.restored",
        targetType: "project",
        targetId: id,
        targetLabel: found.name,
      });
      return found;
    }, patientTransaction);
    if (!project) {
      return { error: "Este projecto não está ocultado." };
    }
    if (project === "owner-hidden") {
      return {
        error: "A conta responsável por este projecto está oculta. Reponha primeiro a conta.",
      };
    }
    await tell(project.owner, {
      subject: `O projecto ${project.name} voltou a estar público`,
      message: `A equipa da Plura repôs o projecto ${project.name}. Está outra vez público.`,
      path: `/projectos/${project.slug ?? ""}`,
    });
    return { done: "Projecto reposto." };
  });
}

// ------------------------------------------------------------------ badges

const editorial = {
  "staff-pick": "Escolha da equipa",
  "project-of-month": "Projecto do mês",
} as const;

/**
 * Gives or takes back one of the two badges the team chooses by hand. They
 * are editorial and say so: popularity has the ranking, this is a choice.
 */
export async function setEditorialBadge(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const badgeKey = z.enum(["staff-pick", "project-of-month"]).safeParse(form.get("badge")).data;
  const grant = form.get("grant") === "true";
  if (!id || !badgeKey) {
    return { error: FAILED };
  }
  // The project of the month belongs to the month it is chosen in.
  const period = badgeKey === "project-of-month" ? monthKeyOf(new Date()) : "";
  return run("change an editorial badge", async () => {
    const result = await db().$transaction(async (tx) => {
      const project = await tx.project.findFirst({
        where: { id, status: "published" },
        select: { name: true, slug: true, ownerId: true },
      });
      if (!project) {
        return { error: "Este projecto já não está publicado." };
      }
      const held = await tx.projectBadge.findFirst({
        where: { projectId: id, badgeKey, ...(grant && { period }) },
        orderBy: { awardedAt: "desc" },
        select: { id: true },
      });
      if (grant === Boolean(held)) {
        return {
          error: grant
            ? "Este projecto já tem este distintivo."
            : "Este projecto não tem este distintivo.",
        };
      }
      if (grant && badgeKey === "project-of-month") {
        const other = await tx.projectBadge.findFirst({
          where: { badgeKey, period },
          select: { project: { select: { name: true } } },
        });
        if (other) {
          return { error: `O projecto deste mês já é ${other.project.name}. Retire-lho primeiro.` };
        }
      }
      if (grant) {
        await tx.projectBadge.create({ data: { projectId: id, badgeKey, period } });
      } else if (held) {
        await tx.projectBadge.delete({ where: { id: held.id } });
      }
      await record(tx, actor, {
        action: grant ? "badge.granted" : "badge.revoked",
        targetType: "project",
        targetId: id,
        targetLabel: project.name,
        reason: editorial[badgeKey],
      });
      return { project };
    }, patientTransaction);
    if ("error" in result) {
      return { error: result.error };
    }
    if (grant) {
      await projectBadgeEarned(result.project.ownerId, {
        badgeKey,
        project: result.project.name,
        slug: result.project.slug,
        period: period || null,
      });
    }
    return { done: grant ? "Distintivo atribuído." : "Distintivo retirado." };
  });
}

// ------------------------------------------------------------------- votes

/** Stops a suspicious vote from counting, or lets it count again. The vote itself is never deleted. */
export async function setVoteValidity(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const projectId = idOf(form, "projectId");
  const userId = idOf(form, "userId");
  const valid = form.get("valid") === "true";
  if (!projectId || !userId) {
    return { error: FAILED };
  }
  const given = valid ? { reason: undefined } : reasonOf(form);
  if ("error" in given) {
    return { error: given.error };
  }
  return run("change a vote", async () => {
    const changed = await db().$transaction(async (tx) => {
      const vote = await tx.projectVote.findUnique({
        where: { projectId_userId: { projectId, userId } },
        select: {
          valid: true,
          value: true,
          user: { select: { name: true } },
          project: { select: { name: true } },
        },
      });
      if (vote?.value !== 1 || vote.valid !== !valid) {
        return false;
      }
      await tx.projectVote.update({
        where: { projectId_userId: { projectId, userId } },
        data: { valid },
      });
      await recount(tx, projectId);
      await record(tx, actor, {
        action: valid ? "vote.restored" : "vote.invalidated",
        targetType: "vote",
        targetId: `${projectId}:${userId}`,
        targetLabel: `${vote.user.name} em ${vote.project.name}`,
        reason: given.reason,
      });
      return true;
    }, patientTransaction);
    return changed
      ? { done: valid ? "Voto reposto." : "Voto invalidado." }
      : { error: "Este voto já não está nesse estado." };
  });
}

// ---------------------------------------------------------------- comments

/**
 * Hides, shows or deletes a comment, or sets its reports aside. Whatever is
 * decided, every open report on it is closed at once.
 */
export async function moderateComment(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("moderator");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const decision = z
    .enum(["hide", "show", "delete", "dismiss"])
    .safeParse(form.get("decision")).data;
  if (!id || !decision) {
    return { error: FAILED };
  }
  const needsReason = decision === "hide" || decision === "delete";
  const given = needsReason ? reasonOf(form) : { reason: undefined };
  if ("error" in given) {
    return { error: given.error };
  }
  const actions = {
    hide: "comment.hidden",
    show: "comment.shown",
    delete: "comment.deleted",
    dismiss: "reports.dismissed",
  } as const;

  return run("moderate a comment", async () => {
    const comment = await db().$transaction(async (tx) => {
      const found = await tx.projectComment.findUnique({
        where: { id },
        select: {
          body: true,
          status: true,
          deletedAt: true,
          projectId: true,
          author: { select: { id: true, email: true, name: true } },
          project: { select: { name: true, slug: true } },
        },
      });
      if (!found || found.deletedAt) {
        return null;
      }
      if (decision === "hide" && found.status === "hidden") {
        return null;
      }
      if (decision === "show" && found.status === "visible") {
        return null;
      }
      // The record is written first: deleting takes the reports away with the comment.
      await record(tx, actor, {
        action: actions[decision],
        targetType: "comment",
        targetId: id,
        targetLabel: `"${excerpt(found.body)}" em ${found.project.name}`,
        reason: given.reason,
      });
      await tx.commentReport.updateMany({
        where: { commentId: id, resolvedAt: null },
        data: { resolvedAt: new Date() },
      });
      if (decision === "delete") {
        await removeComment(tx, id);
      } else if (decision !== "dismiss") {
        await tx.projectComment.update({
          where: { id },
          // A decision about the comment itself replaces the mark left by hiding the account.
          data: { status: decision === "hide" ? "hidden" : "visible", hiddenWithAuthor: false },
        });
      }
      await recountComments(tx, found.projectId);
      return found;
    }, patientTransaction);
    if (!comment) {
      return { error: "Este comentário já não está nesse estado." };
    }

    const where = `no projecto ${comment.project.name}`;
    const path = `/projectos/${comment.project.slug ?? ""}`;
    if (decision === "hide") {
      await tell(comment.author, {
        path,
        subject: "Um comentário seu foi ocultado",
        message: `A equipa da Plura ocultou um comentário seu ${where}:\n\n"${excerpt(comment.body)}"`,
        reason: given.reason,
      });
    } else if (decision === "delete") {
      await tell(comment.author, {
        path,
        subject: "Um comentário seu foi apagado",
        message: `A equipa da Plura apagou um comentário seu ${where}:\n\n"${excerpt(comment.body)}"`,
        reason: given.reason,
      });
    } else if (decision === "show") {
      await tell(comment.author, {
        subject: "Um comentário seu voltou a estar visível",
        message: `A equipa da Plura repôs um comentário seu ${where}.`,
        path,
      });
    }
    const done = {
      hide: "Comentário ocultado.",
      show: "Comentário reposto.",
      delete: "Comentário apagado.",
      dismiss: "Denúncias arquivadas.",
    };
    return { done: done[decision] };
  });
}

// ------------------------------------------------------------------- users

const personSelect = { id: true, name: true, email: true, role: true, bannedAt: true } as const;

type Tx = Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0];

/** The team has dealt with the target: its open reports leave the list. */
async function closeReports(tx: Tx, targetType: ReportTarget, targetId: string) {
  const { count } = await tx.report.updateMany({
    where: { targetType, targetId, resolvedAt: null },
    data: { resolvedAt: new Date() },
  });
  return count;
}

/** The account an administrator wants to change, and why they may not, if so. */
async function target(tx: Tx, actor: CurrentUser, userId: string) {
  const [person, admins] = await Promise.all([
    tx.user.findUnique({
      where: { id: userId },
      select: { ...personSelect, hiddenAt: true, trusted: true },
    }),
    tx.user.count({ where: { role: "admin", bannedAt: null } }),
  ]);
  return { person, refusal: sanctionRefusal(actor.id, person, admins) };
}

/** Hides an account from the public, or shows it again. The person keeps their access and is told why. */
export async function setUserHidden(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const hide = form.get("hidden") === "true";
  if (!id) {
    return { error: FAILED };
  }
  const given = hide ? reasonOf(form) : { reason: undefined };
  if ("error" in given) {
    return { error: given.error };
  }
  return run("hide an account", async () => {
    const result = await db().$transaction(async (tx) => {
      const { person, refusal } = await target(tx, actor, id);
      if (!person || refusal) {
        return { error: refusal ?? FAILED };
      }
      if (Boolean(person.hiddenAt) === hide) {
        return { error: "Esta conta já está nesse estado." };
      }
      await tx.user.update({
        where: { id },
        data: { hiddenAt: hide ? new Date() : null, hiddenReason: given.reason ?? null },
      });
      if (hide) {
        await closeReports(tx, "profile", id);
      }
      const content = hide ? await hideContentOf(tx, id) : await showContentOf(tx, id);
      await record(tx, actor, {
        action: hide ? "user.hidden" : "user.unhidden",
        targetType: "user",
        targetId: id,
        // How much went with the account, or came back with it, stays on the record.
        targetLabel: `${person.name} (${contentSummary(content)})`,
        reason: given.reason,
      });
      return { person, content };
    }, patientTransaction);
    if ("error" in result) {
      return { error: result.error };
    }
    await tell(
      result.person,
      hide
        ? {
            path: "/conta",
            subject: "O seu perfil na Plura foi ocultado",
            message:
              "A equipa da Plura ocultou a sua conta. O público deixou de ver o seu perfil, os seus projectos e os seus comentários. Você continua a poder entrar e a ver o seu conteúdo, mas não pode publicar nem comentar enquanto a conta estiver oculta.",
            reason: given.reason,
          }
        : {
            path: "/conta",
            subject: "O seu perfil na Plura voltou a estar público",
            message:
              "A equipa da Plura repôs a sua conta. O seu perfil, os seus projectos e os seus comentários estão outra vez públicos.",
          },
    );
    const summary = contentSummary(result.content);
    return {
      done: hide ? `Conta ocultada, com ${summary}.` : `Conta reposta, com ${summary}.`,
    };
  });
}

/** Bans an account: it can no longer sign in. There is no way back from the interface. */
export async function banUser(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const sessionError = await confirmStaffSession(actor);
  if (sessionError) {
    return { error: sessionError };
  }
  const id = idOf(form);
  const given = reasonOf(form);
  if (!id) {
    return { error: FAILED };
  }
  if ("error" in given) {
    return { error: given.error };
  }
  if (form.get("confirm") !== "BANIR") {
    return { error: "Escreva BANIR para confirmar. Esta acção não tem volta." };
  }
  return run("ban an account", async () => {
    const result = await db().$transaction(async (tx) => {
      const { person, refusal } = await target(tx, actor, id);
      if (!person || refusal) {
        return { error: refusal ?? FAILED };
      }
      const now = new Date();
      await tx.user.update({
        where: { id },
        data: {
          bannedAt: now,
          banReason: given.reason,
          // A banned account has no public profile and no part in the team.
          hiddenAt: person.hiddenAt ?? now,
          role: "user",
          trusted: false,
        },
      });
      // Every device is signed out at once.
      await tx.session.deleteMany({ where: { userId: id } });
      await closeReports(tx, "profile", id);
      // An account hidden before has nothing left in public; this covers the rest.
      await hideContentOf(tx, id);
      await record(tx, actor, {
        action: "user.banned",
        targetType: "user",
        targetId: id,
        targetLabel: person.name,
        reason: given.reason,
      });
      return { person };
    }, patientTransaction);
    if ("error" in result) {
      return { error: result.error };
    }
    await tell(result.person, {
      silent: true,
      subject: "A sua conta na Plura foi banida",
      message: "A equipa da Plura baniu a sua conta. Já não é possível entrar com ela.",
      reason: given.reason,
    });
    return { done: "Conta banida." };
  });
}

/** Marks someone as a trusted creator, whose projects skip the review queue, or takes the mark away. */
export async function setUserTrusted(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const trusted = form.get("trusted") === "true";
  if (!id) {
    return { error: FAILED };
  }
  return run("trust an account", async () => {
    return db().$transaction(async (tx): Promise<AdminState> => {
      const person = await tx.user.findUnique({
        where: { id },
        select: { name: true, trusted: true, bannedAt: true },
      });
      if (!person || person.bannedAt || person.trusted === trusted) {
        return { error: "Esta conta já está nesse estado." };
      }
      await tx.user.update({ where: { id }, data: { trusted } });
      await record(tx, actor, {
        action: trusted ? "user.trusted" : "user.untrusted",
        targetType: "user",
        targetId: id,
        targetLabel: person.name,
      });
      return { done: trusted ? "Marcado como criador de confiança." : "Marca retirada." };
    }, patientTransaction);
  });
}

/** Gives someone one of the badges only the team gives, or takes it back. The person is told. */
export async function setUserBadge(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const badgeKey = form.get("badge");
  const verification = badgeKey === profileVerification.key;
  const badge = verification
    ? profileVerification
    : manualBadges.find((item) => item.key === badgeKey);
  const grant = form.get("grant") === "true";
  if (!id || !badge) {
    return { error: FAILED };
  }
  const state = await run("change a person's badge", async () => {
    return db().$transaction(async (tx): Promise<AdminState> => {
      const person = await tx.user.findUnique({
        where: { id },
        select: {
          name: true,
          bannedAt: true,
          profile: { select: { shownBadge: true } },
          badges: { where: { badgeKey: badge.key }, select: { id: true } },
        },
      });
      const held = person?.badges[0];
      if (!person || person.bannedAt || Boolean(held) === grant) {
        return { error: "Esta conta já está nesse estado." };
      }
      if (grant) {
        await tx.userBadge.create({ data: { userId: id, badgeKey: badge.key } });
      } else if (held) {
        await tx.userBadge.delete({ where: { id: held.id } });
        // A name never keeps pointing at a badge that was taken back.
        if (person.profile?.shownBadge === badge.key) {
          await tx.profile.update({ where: { userId: id }, data: { shownBadge: null } });
        }
      }
      await record(tx, actor, {
        action: grant ? "badge.granted" : "badge.revoked",
        targetType: "user",
        targetId: id,
        targetLabel: person.name,
        reason: badge.name,
      });
      if (verification) {
        return { done: grant ? "Perfil verificado." : "Verificação do perfil retirada." };
      }
      return {
        done: grant ? `Distintivo ${badge.name} atribuído.` : `Distintivo ${badge.name} retirado.`,
      };
    }, patientTransaction);
  });
  if (state.done) {
    try {
      const message = verification
        ? grant
          ? "A equipa da Plura verificou o seu perfil."
          : "A equipa da Plura retirou a verificação do seu perfil."
        : grant
          ? `A equipa da Plura atribuiu-lhe o distintivo ${badge.name}.`
          : `A equipa da Plura retirou-lhe o distintivo ${badge.name}.`;
      await teamDecided(id, message, "/definicoes/perfil");
    } catch (error) {
      console.error("Could not tell the person about the badge", error);
    }
  }
  return state;
}

/** Gives someone a place in the team, or takes it away. */
export async function setUserRole(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const sessionError = await confirmStaffSession(actor);
  if (sessionError) {
    return { error: sessionError };
  }
  const id = idOf(form);
  const role = roleSchema.safeParse(form.get("role")).data;
  if (!id || !role) {
    return { error: FAILED };
  }
  return run("change a role", async () => {
    const result = await db().$transaction(async (tx) => {
      const { person, refusal } = await target(tx, actor, id);
      if (!person || refusal) {
        return { error: refusal ?? FAILED };
      }
      if (person.role === role) {
        return { error: "Esta conta já tem esse papel." };
      }
      await tx.user.update({ where: { id }, data: { role } });
      await record(tx, actor, {
        action: "role.changed",
        targetType: "user",
        targetId: id,
        targetLabel: person.name,
        reason: `De ${roleLabel(person.role)} para ${roleLabel(role)}`,
      });
      return { person };
    }, patientTransaction);
    if ("error" in result) {
      return { error: result.error };
    }
    await tell(result.person, {
      path: "/conta",
      subject: "O seu papel na Plura mudou",
      message: `A equipa da Plura mudou o papel da sua conta. É agora: ${roleLabel(role)}.`,
    });
    return { done: "Papel alterado." };
  });
}

// ---------------------------------------------------------------- settings

/** Turns the review of new projects on or off. What is already public stays public either way. */
export async function setReview(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const value = form.get("review") === "on" ? "on" : "off";
  // Projects and announcements each have a switch of their own.
  const announcements = form.get("which") === "announcements";
  const key = announcements ? ANNOUNCEMENT_REVIEW_KEY : REVIEW_KEY;
  return run("change the review switch", async () => {
    await db().$transaction(async (tx) => {
      await tx.setting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      });
      await record(tx, actor, {
        action: "setting.changed",
        targetType: "setting",
        targetId: key,
        targetLabel: announcements ? "Revisão de anúncios" : "Revisão de projectos",
        reason: value === "on" ? "Ligada" : "Desligada",
      });
    }, patientTransaction);
    return { done: value === "on" ? "Revisão ligada." : "Revisão desligada." };
  });
}

/** Closes the site for maintenance, or opens it again. The team keeps getting in. */
export async function setMaintenance(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const value = form.get("maintenance") === "on" ? "on" : "off";
  return run("change the maintenance switch", async () => {
    await db().$transaction(async (tx) => {
      await tx.setting.upsert({
        where: { key: MAINTENANCE_KEY },
        create: { key: MAINTENANCE_KEY, value },
        update: { value },
      });
      await record(tx, actor, {
        action: "setting.changed",
        targetType: "setting",
        targetId: MAINTENANCE_KEY,
        targetLabel: "Modo de manutenção",
        reason: value === "on" ? "Ligado" : "Desligado",
      });
    }, patientTransaction);
    return {
      done:
        value === "on"
          ? "Site em manutenção. Só a equipa entra."
          : "Manutenção terminada. O site está aberto.",
    };
  });
}

// ------------------------------------------------------------------ launch

/**
 * Sets when the site opens to everyone, or opens it now. Until that moment
 * only the team gets in and everyone else sees the countdown.
 */
export async function setLaunch(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const openNow = form.get("open") === "now";
  const field = form.get("launchAt");
  const given = typeof field === "string" ? field : "";
  const moment = openNow ? null : fromLuandaInput(given);
  if (!openNow && !moment) {
    return { error: "Escolha o dia e a hora da abertura." };
  }
  if (moment && moment.getTime() <= Date.now()) {
    return { error: "Essa data já passou. Escolha uma data futura, ou abra o site agora." };
  }
  const value = moment ? moment.toISOString() : OPEN_NOW;
  return run("change the launch date", async () => {
    await db().$transaction(async (tx) => {
      await tx.setting.upsert({
        where: { key: LAUNCH_KEY },
        create: { key: LAUNCH_KEY, value },
        update: { value },
      });
      await record(tx, actor, {
        action: "setting.changed",
        targetType: "setting",
        targetId: LAUNCH_KEY,
        targetLabel: "Abertura do site",
        reason: moment ? `Marcada para ${luandaLabel(moment)}` : "Aberto agora",
      });
    }, patientTransaction);
    return {
      done: moment
        ? `Abertura marcada para ${luandaLabel(moment)}, hora de Luanda. Até lá só a equipa entra.`
        : "O site está aberto a todos.",
    };
  });
}

/**
 * Invites addresses to come in before the site opens: the first creators.
 * An address already invited is left as it is, and is not written to again.
 */
export async function inviteCreators(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const text = form.get("emails");
  const { valid, invalid } = parseAddresses(typeof text === "string" ? text : "");
  if (invalid.length > 0) {
    return { error: `Não são endereços de email: ${invalid.slice(0, 5).join(", ")}.` };
  }
  if (valid.length === 0) {
    return { error: "Escreva pelo menos um endereço de email." };
  }
  if (valid.length > INVITES_AT_ONCE) {
    return { error: `Convide no máximo ${INVITES_AT_ONCE} endereços de cada vez.` };
  }
  const send = form.get("send") === "on";
  return run("invite creators", async () => {
    const known = await db().earlyAccess.findMany({
      where: { email: { in: valid } },
      select: { email: true },
    });
    const already = new Set(known.map((entry) => entry.email));
    const fresh = valid.filter((email) => !already.has(email));
    if (fresh.length === 0) {
      return { done: "Esses endereços já estavam convidados." };
    }
    await db().$transaction(async (tx) => {
      await tx.earlyAccess.createMany({
        data: fresh.map((email) => ({ email })),
        skipDuplicates: true,
      });
      await record(tx, actor, {
        action: "setting.changed",
        targetType: "setting",
        targetId: "early-access",
        targetLabel: "Convites antes da abertura",
        reason: `${fresh.length} ${fresh.length === 1 ? "endereço convidado" : "endereços convidados"}`,
      });
    }, patientTransaction);
    const count = fresh.length === 1 ? "1 convite guardado" : `${fresh.length} convites guardados`;
    if (!send) {
      return { done: `${count}. Não foi enviado email.` };
    }
    try {
      await sendEmails(fresh.map((email) => inviteEmail(email, env().BETTER_AUTH_URL)));
      await db().earlyAccess.updateMany({
        where: { email: { in: fresh } },
        data: { sentAt: new Date() },
      });
    } catch (error) {
      console.error("Could not send the invitations", error);
      // The invitations stand: the people can already create their accounts.
      return { error: `${count}, mas o email não saiu. Avise as pessoas por outro meio.` };
    }
    return { done: `${count} e email enviado.` };
  });
}

/** Takes an invitation back. An account already created stays, but no longer gets in before the opening. */
export async function removeInvite(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = form.get("id");
  if (typeof id !== "string" || !id) {
    return { error: "Convite não encontrado." };
  }
  return run("remove an invitation", async () => {
    await db().$transaction(async (tx) => {
      const removed = await tx.earlyAccess.deleteMany({ where: { id } });
      if (removed.count > 0) {
        await record(tx, actor, {
          action: "setting.changed",
          targetType: "setting",
          targetId: "early-access",
          targetLabel: "Convites antes da abertura",
          reason: "1 convite retirado",
        });
      }
    }, patientTransaction);
    return { done: "Convite retirado." };
  });
}

/**
 * Tells the waiting list that the site opened, one batch at a time. Only
 * once it has: the email says so. Each address is written to exactly once.
 */
export async function notifyWaitlist(_: AdminState, _form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const sessionError = await confirmStaffSession(actor);
  if (sessionError) {
    return { error: sessionError };
  }
  if (isBeforeLaunch(await launchDate(), new Date())) {
    return { error: "O site ainda não abriu. O aviso só se envia depois da abertura." };
  }
  return run("notify the waiting list", async () => {
    const waiting = await db().waitlistEntry.findMany({
      where: { notifiedAt: null },
      orderBy: { createdAt: "asc" },
      take: EMAIL_BATCH,
      select: { id: true, email: true },
    });
    if (waiting.length === 0) {
      return { done: "Não há ninguém por avisar." };
    }
    const ids = waiting.map((entry) => entry.id);
    // Marked first: if the send fails they are put back, and nobody is ever written to twice.
    await db().waitlistEntry.updateMany({
      where: { id: { in: ids }, notifiedAt: null },
      data: { notifiedAt: new Date() },
    });
    try {
      await sendEmails(waiting.map((entry) => launchEmail(entry.email, env().BETTER_AUTH_URL)));
    } catch (error) {
      await db().waitlistEntry.updateMany({
        where: { id: { in: ids } },
        data: { notifiedAt: null },
      });
      throw error;
    }
    const left = await db().waitlistEntry.count({ where: { notifiedAt: null } });
    await db().$transaction(async (tx) => {
      await record(tx, actor, {
        action: "setting.changed",
        targetType: "setting",
        targetId: "waitlist",
        targetLabel: "Lista de espera",
        reason: `Aviso de abertura enviado a ${waiting.length}`,
      });
    }, patientTransaction);
    return {
      done:
        left > 0
          ? `Aviso enviado a ${waiting.length}. Faltam ${left}: carregue outra vez.`
          : `Aviso enviado a ${waiting.length}. A lista está toda avisada.`,
    };
  });
}

// ----------------------------------------------------------------- reports

/** Closes the reports against a project or a profile without acting on it. */
export async function dismissReports(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("moderator");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const targetId = idOf(form, "targetId");
  const targetType = z.enum(reportTargets).safeParse(form.get("targetType")).data;
  if (!targetId || !targetType) {
    return { error: FAILED };
  }
  return run("dismiss reports", async () => {
    const closed = await db().$transaction(async (tx) => {
      const count = await closeReports(tx, targetType, targetId);
      if (count === 0) {
        return 0;
      }
      const label =
        targetType === "project"
          ? (await tx.project.findUnique({ where: { id: targetId }, select: { name: true } }))?.name
          : (await tx.user.findUnique({ where: { id: targetId }, select: { name: true } }))?.name;
      await record(tx, actor, {
        action: "target-reports.dismissed",
        targetType: targetType === "project" ? "project" : "user",
        targetId,
        targetLabel: `${label ?? targetId} (${count === 1 ? "1 denúncia" : `${count} denúncias`})`,
      });
      return count;
    }, patientTransaction);
    return closed === 0
      ? { error: "Estas denúncias já foram tratadas." }
      : { done: "Denúncias arquivadas." };
  });
}

// --------------------------------------------------------------- proposals

/** Accepts or sends back the changes an owner proposed to a published project. */
export async function reviewRevision(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("moderator");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const decision = z.enum(["approve", "reject"]).safeParse(form.get("decision")).data;
  const version = z.iso.datetime().safeParse(form.get("version")).data;
  const approve = decision === "approve";
  if (!id || !decision || !version) {
    return { error: FAILED };
  }
  const given = approve ? { reason: undefined } : reasonOf(form);
  if ("error" in given) {
    return { error: given.error };
  }
  return run("review a proposal", async () => {
    const result = await db().$transaction(async (tx) => {
      const revision = await tx.projectRevision.findFirst({
        where: { id, status: "pending", updatedAt: new Date(version) },
        include: { project: { include: { owner: { select: personSelect } } } },
      });
      const stale = {
        error: "A proposta mudou desde que abriu a página. Actualize a fila antes de decidir.",
      };
      if (!revision) {
        return stale;
      }
      const { project } = revision;
      const changes = readChanges(revision.changes);
      if (approve) {
        if (project.status !== "published") {
          return { error: "Este projecto já não está publicado." };
        }
        if (!hasChanges(changes)) {
          return { error: "Esta proposta não tem alterações que se possam aplicar." };
        }
        if (!(await applyRevision(tx, project, revision, changes))) {
          return stale;
        }
      } else {
        const { count } = await tx.projectRevision.updateMany({
          where: { id, status: "pending", updatedAt: new Date(version) },
          data: { status: "rejected", note: given.reason ?? null },
        });
        if (count === 0) {
          return stale;
        }
      }
      await record(tx, actor, {
        action: approve ? "revision.approved" : "revision.rejected",
        targetType: "project",
        targetId: project.id,
        // Which fields were at stake stays on the record with the name.
        targetLabel: `${project.name} (${changedLabels(changes)})`,
        reason: given.reason,
      });
      return { project };
    }, patientTransaction);
    if ("error" in result) {
      return { error: result.error };
    }
    const { project } = result;
    await tell(
      project.owner,
      approve
        ? {
            subject: `As alterações ao projecto ${project.name} foram aprovadas`,
            message: `A equipa da Plura aprovou as alterações que propôs ao projecto ${project.name}. Já estão na página pública.`,
            path: project.slug ? `/projectos/${project.slug}` : "/projectos/meus",
          }
        : {
            subject: `As alterações ao projecto ${project.name} não foram aceites`,
            message: `A equipa da Plura não aceitou as alterações que propôs ao projecto ${project.name}. A página pública continua como estava. Pode corrigir a proposta e enviá-la outra vez.`,
            reason: given.reason,
            path: `/publicar/${project.id}`,
          },
    );
    return { done: approve ? "Alterações aprovadas e publicadas." : "Proposta devolvida." };
  });
}

// ------------------------------------------------------------ announcements

const announcementWithOwner = {
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      ownerId: true,
      owner: { select: { id: true, email: true, name: true } },
    },
  },
} as const;

/** Decides an announcement that is waiting. It competes in the week it is approved in. */
export async function reviewAnnouncement(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("moderator");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const approve = form.get("decision") === "approve";
  if (!id) {
    return { error: FAILED };
  }
  const given = approve ? { reason: undefined } : reasonOf(form);
  if ("error" in given) {
    return { error: given.error };
  }
  return run("review an announcement", async () => {
    let result;
    try {
      result = await db().$transaction(async (tx) => {
        const found = await tx.announcement.findFirst({
          where: { id, status: "in-review" },
          include: announcementWithOwner,
        });
        if (!found) {
          return { error: "Este anúncio já não está à espera." };
        }
        if (approve && found.project.status !== "published") {
          return { error: "O projecto deste anúncio já não está publicado." };
        }
        await tx.announcement.update({
          where: { id },
          data: approve
            ? publication(new Date())
            : { status: "rejected", reviewNote: given.reason ?? null },
        });
        await record(tx, actor, {
          action: approve ? "announcement.approved" : "announcement.rejected",
          targetType: "project",
          targetId: found.project.id,
          targetLabel: `"${found.title}" de ${found.project.name}`,
          reason: given.reason,
        });
        return { found };
      }, patientTransaction);
    } catch (error) {
      // The project made another announcement public in this same week.
      if (isUniqueViolation(error)) {
        return { error: "Este projecto já tem um anúncio público nesta semana." };
      }
      throw error;
    }
    if ("error" in result) {
      return { error: result.error };
    }
    const { found } = result;
    const { project } = found;
    await tell(
      project.owner,
      approve
        ? {
            subject: `O anúncio do projecto ${project.name} está publicado`,
            message: `A equipa da Plura aprovou o anúncio "${found.title}". Já está no ranking desta semana.`,
            path: "/ranking",
          }
        : {
            subject: `O anúncio do projecto ${project.name} não foi aceite`,
            message: `A equipa da Plura não aceitou o anúncio "${found.title}". Pode enviar outro.`,
            reason: given.reason,
            path: `/publicar/${project.id}/anunciar`,
          },
    );
    if (approve) {
      await announcementPublished({ title: found.title, project });
    }
    return { done: approve ? "Anúncio aprovado e publicado." : "Anúncio devolvido." };
  });
}

/** Takes a public announcement out of sight, or puts it back. Its supports are kept. */
export async function setAnnouncementHidden(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("moderator");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const hide = form.get("hidden") === "true";
  if (!id) {
    return { error: FAILED };
  }
  const given = hide ? reasonOf(form) : { reason: undefined };
  if ("error" in given) {
    return { error: given.error };
  }
  return run("hide an announcement", async () => {
    const found = await db().$transaction(async (tx) => {
      const announcement = await tx.announcement.findFirst({
        where: { id, status: hide ? "published" : "hidden" },
        include: announcementWithOwner,
      });
      if (!announcement) {
        return null;
      }
      // The week it competed in stays with it: hiding does not free the week for another.
      await tx.announcement.update({
        where: { id },
        data: hide
          ? { status: "hidden", reviewNote: given.reason ?? null }
          : { status: "published", reviewNote: null },
      });
      await record(tx, actor, {
        action: hide ? "announcement.hidden" : "announcement.restored",
        targetType: "project",
        targetId: announcement.project.id,
        targetLabel: `"${announcement.title}" de ${announcement.project.name}`,
        reason: given.reason,
      });
      return announcement;
    }, patientTransaction);
    if (!found) {
      return { error: "Este anúncio já não está nesse estado." };
    }
    await tell(
      found.project.owner,
      hide
        ? {
            subject: `O anúncio do projecto ${found.project.name} foi ocultado`,
            message: `A equipa da Plura ocultou o anúncio "${found.title}". Deixou de aparecer no ranking e na página do projecto.`,
            reason: given.reason,
            path: `/publicar/${found.project.id}/anunciar`,
          }
        : {
            subject: `O anúncio do projecto ${found.project.name} voltou a estar público`,
            message: `A equipa da Plura repôs o anúncio "${found.title}".`,
            path: `/publicar/${found.project.id}/anunciar`,
          },
    );
    return { done: hide ? "Anúncio ocultado." : "Anúncio reposto." };
  });
}

// ------------------------------------------------------------- features

const featureWithOwner = {
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      owner: { select: { id: true, email: true, name: true } },
      features: { select: { id: true, status: true, startsAt: true, endsAt: true } },
    },
  },
} as const;

const featureDay = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

/** The dates of a feature that starts on a day and lasts some days, in Luanda's days. */
function periodOf(form: FormData): { startsAt: Date; endsAt: Date } | { error: string } {
  const parsed = featurePeriodSchema.safeParse({
    startsOn: form.get("startsOn"),
    days: form.get("days"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? FAILED };
  }
  const startsAt = startOfDay(parsed.data.startsOn);
  const endsAt = new Date(
    endOfDay(parsed.data.startsOn).getTime() + (parsed.data.days - 1) * 24 * 60 * 60 * 1000,
  );
  return endsAt <= new Date() ? { error: "Este período já terminou." } : { startsAt, endsAt };
}

/** Approves a request with its dates, or refuses it with a reason. Commercial, so the administration's alone. */
export async function reviewFeature(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  const approve = form.get("decision") === "approve";
  if (!id) {
    return { error: FAILED };
  }
  const given = approve ? { reason: undefined } : reasonOf(form);
  if ("error" in given) {
    return { error: given.error };
  }
  const period = approve ? periodOf(form) : null;
  if (period && "error" in period) {
    return { error: period.error };
  }
  return run("review a feature request", async () => {
    const result = await db().$transaction(async (tx) => {
      const found = await tx.feature.findFirst({
        where: { id, status: "requested" },
        include: featureWithOwner,
      });
      if (!found) {
        return { error: "Este pedido já não está à espera." };
      }
      if (approve && found.project.status !== "published") {
        return { error: "O projecto deste pedido já não está publicado." };
      }
      await tx.feature.update({
        where: { id },
        data: period
          ? { status: "approved", ...period, decidedAt: new Date(), reviewNote: null }
          : { status: "rejected", decidedAt: new Date(), reviewNote: given.reason ?? null },
      });
      await record(tx, actor, {
        action: approve ? "feature.approved" : "feature.rejected",
        targetType: "project",
        targetId: found.project.id,
        targetLabel: found.project.name,
        reason: given.reason,
      });
      return { found };
    }, patientTransaction);
    if ("error" in result) {
      return { error: result.error };
    }
    const { project } = result.found;
    await tell(
      project.owner,
      period
        ? {
            subject: `O destaque do projecto ${project.name} foi aprovado`,
            message: `O projecto fica em destaque de ${featureDay.format(period.startsAt)} a ${featureDay.format(new Date(period.endsAt.getTime() - 1))}, identificado como patrocinado.`,
            path: `/publicar/${project.id}/destacar`,
          }
        : {
            subject: `O pedido de destaque do projecto ${project.name} não foi aceite`,
            message: "A equipa da Plura não aceitou o pedido de destaque. Pode enviar outro.",
            reason: given.reason,
            path: `/publicar/${project.id}/destacar`,
          },
    );
    return { done: approve ? "Destaque aprovado." : "Pedido recusado." };
  });
}

/** Features a published project without a request, as agreed with its owner outside the site. */
export async function createFeature(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const slug = form.get("slug");
  const period = periodOf(form);
  if ("error" in period) {
    return { error: period.error };
  }
  if (typeof slug !== "string" || slug.trim() === "") {
    return { error: "Indique o projecto." };
  }
  return run("feature a project", async () => {
    const now = new Date();
    const project = await db().project.findFirst({
      where: { slug: slug.trim().toLowerCase(), status: "published" },
      select: featureWithOwner.project.select,
    });
    if (!project) {
      return { error: "Não há nenhum projecto publicado com esse endereço." };
    }
    if (project.features.some((feature) => isOpen(featureState(feature, now)))) {
      return { error: "Este projecto já tem um destaque no ar, agendado ou pedido." };
    }
    const days = Math.round((period.endsAt.getTime() - period.startsAt.getTime()) / 86_400_000);
    await db().$transaction(async (tx) => {
      await tx.feature.create({
        data: { projectId: project.id, status: "approved", days, ...period, decidedAt: now },
      });
      await record(tx, actor, {
        action: "feature.created",
        targetType: "project",
        targetId: project.id,
        targetLabel: project.name,
      });
    }, patientTransaction);
    await tell(project.owner, {
      subject: `O projecto ${project.name} vai estar em destaque`,
      message: `O projecto fica em destaque de ${featureDay.format(period.startsAt)} a ${featureDay.format(new Date(period.endsAt.getTime() - 1))}, identificado como patrocinado.`,
      path: `/publicar/${project.id}/destacar`,
    });
    return { done: "Projecto posto em destaque." };
  });
}

/** Ends a feature that is on air or scheduled, from this instant. */
export async function endFeature(_: AdminState, form: FormData): Promise<AdminState> {
  const actor = await staff("admin");
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = idOf(form);
  if (!id) {
    return { error: FAILED };
  }
  const given = reasonOf(form);
  if ("error" in given) {
    return { error: given.error };
  }
  return run("end a feature", async () => {
    const now = new Date();
    const found = await db().$transaction(async (tx) => {
      const feature = await tx.feature.findFirst({
        where: { id, status: "approved", endsAt: { gt: now } },
        include: featureWithOwner,
      });
      if (!feature) {
        return null;
      }
      // One that had not started leaves no period behind: it never ran.
      const started = feature.startsAt !== null && feature.startsAt <= now;
      await tx.feature.update({
        where: { id },
        data: started
          ? // The owner hears of it from this decision, so no end notice is owed.
            { endsAt: now, endNoticeAt: now, reviewNote: given.reason }
          : { status: "cancelled", reviewNote: given.reason },
      });
      await record(tx, actor, {
        action: "feature.ended",
        targetType: "project",
        targetId: feature.project.id,
        targetLabel: feature.project.name,
        reason: given.reason,
      });
      return feature;
    }, patientTransaction);
    if (!found) {
      return { error: "Este destaque já terminou." };
    }
    await tell(found.project.owner, {
      subject: `O destaque do projecto ${found.project.name} terminou`,
      message: "A equipa da Plura terminou o destaque antes do fim previsto.",
      reason: given.reason,
      path: `/publicar/${found.project.id}/destacar`,
    });
    return { done: "Destaque terminado." };
  });
}
