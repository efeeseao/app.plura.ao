"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { type z } from "zod";

import { needsReview } from "@/features/admin/rules";
import { accountIsHidden, HIDDEN_ACCOUNT_REFUSAL } from "@/features/admin/sanctions";
import { reviewIsOn } from "@/features/admin/settings";
import { type FormState } from "@/features/auth/actions";
import { creditInviteEmail } from "@/features/auth/emails";
import { UNKNOWN_ERROR } from "@/features/auth/errors";
import { limitReached } from "@/features/auth/limiter";
import { creditAnswered, creditInvited, projectQueued } from "@/features/notifications/events";
import { checkedProjectDetails } from "@/features/projects/freshness";
import { linkFields, VIDEO_HOSTS } from "@/features/projects/links";
import { lockProject } from "@/features/projects/locking";
import { canSubmit } from "@/features/projects/options";
import { toValues } from "@/features/projects/queries";
import {
  creditSchema,
  draftSchema,
  fieldStep,
  materialFields,
  MAX_CREDITS,
  MAX_DRAFTS,
  type ProjectField,
  type ProjectValues,
  publishSchema,
} from "@/features/projects/schema";
import { searchTextOf } from "@/features/projects/search";
import { type SimilarProject, similarProjects } from "@/features/projects/similar";
import { slugCandidates } from "@/features/projects/slug";
import { deleteFiles } from "@/features/projects/storage";
import { awardPioneers } from "@/features/ranking/store";
import { diffMaterial, hasChanges, type MaterialValues } from "@/features/revisions/rules";
import { materialOf } from "@/features/revisions/store";
import type { Prisma } from "@/generated/prisma/client";
import { db, patientTransaction } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { requireOnboardedUser } from "@/lib/session";
import { parseHttpsUrl } from "@/lib/urls";

function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

const orNull = (value: string) => (value === "" ? null : value);

/** The form's values as the database stores them: null for no answer, links written out in full. */
function toData(values: ProjectValues) {
  const link = (value: string, hosts?: readonly string[]) =>
    value === "" ? null : parseHttpsUrl(value, hosts);
  return {
    name: values.name,
    tagline: values.tagline,
    description: values.description,
    mainCategory: orNull(values.mainCategory),
    secondaryCategories: values.secondaryCategories,
    stage: orNull(values.stage),
    availability: orNull(values.availability),
    mainUrl: link(values.mainUrl),
    storeUrl: link(values.storeUrl),
    sourceUrl: link(values.sourceUrl),
    demoUrl: link(values.demoUrl),
    docsUrl: link(values.docsUrl),
    otherUrl: link(values.otherUrl),
    videoUrl: link(values.videoUrl, VIDEO_HOSTS),
    tagLinks: values.tagLinks,
    sourceCode: orNull(values.sourceCode),
    monetization: orNull(values.monetization),
    customerTypes: values.customerTypes,
    baseCountry: orNull(values.baseCountry),
    // A province only means something for a project based in Angola.
    baseProvince: values.baseCountry === "ao" ? orNull(values.baseProvince) : null,
    baseLocality: orNull(values.baseLocality),
    availableSince: orNull(values.availableSince),
    angolaTies: values.angolaTies,
    requests: values.requests,
  };
}

/** The project, if it belongs to the person asking. Every action below starts here. */
async function ownProject(id: unknown) {
  const user = await requireOnboardedUser();
  const project =
    typeof id === "string"
      ? await db().project.findFirst({ where: { id, ownerId: user.id } })
      : null;
  return { user, project };
}

/** Starts a draft and opens it. */
export async function createProject(): Promise<void> {
  const user = await requireOnboardedUser();
  const drafts = await db().project.count({ where: { ownerId: user.id, status: "draft" } });
  if (drafts >= MAX_DRAFTS || (await limitReached("project-create", user.email))) {
    redirect("/projectos/meus?aviso=rascunhos");
  }
  const project = await db().project.create({ data: { ownerId: user.id }, select: { id: true } });
  redirect(`/publicar/${project.id}`);
}

export interface SaveState extends FormState {
  /** On a published project: the state of the proposed changes, or null when there are none. */
  proposal?: string | null;
  /** Public projects that share a link with this one, for the owner to see before sending. */
  similar?: SimilarProject[];
}

/**
 * Keeps what the owner changed in the fields that define a published page as
 * a proposal, apart from the page. Returns the proposal's state.
 */
async function saveProposal(
  tx: Prisma.TransactionClient,
  project: MaterialValues & { id: string },
  proposed: MaterialValues,
): Promise<string | null> {
  const revision = await tx.projectRevision.findUnique({
    where: { projectId: project.id },
    select: { status: true },
  });
  // While the team has it, the proposal is not rewritten under its eyes.
  if (revision?.status === "pending") {
    return "pending";
  }
  const changes = diffMaterial(materialOf(project), proposed);
  if (!hasChanges(changes)) {
    await tx.projectRevision.deleteMany({ where: { projectId: project.id } });
    return null;
  }
  const saved = await tx.projectRevision.upsert({
    where: { projectId: project.id },
    create: { projectId: project.id, changes },
    update: { changes },
    select: { status: true },
  });
  return saved.status;
}

/**
 * Saves the form as it is. Nothing is required, but each answer given must be
 * valid. On a published page, the fields that need the team's review are kept
 * as a proposal and the page stays as it was approved.
 */
export async function saveProject(id: string, input: unknown): Promise<SaveState> {
  const { project } = await ownProject(id);
  if (!project) {
    return { error: "Este projecto não existe ou não é seu." };
  }
  if (project.status === "in-review") {
    return { error: "O projecto está em revisão. Cancele o envio para o voltar a editar." };
  }
  const values =
    typeof input === "object" && input !== null && !("tagLinks" in input)
      ? { ...input, tagLinks: project.tagLinks }
      : input;
  const parsed = draftSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const material = new Set<string>(materialFields);
  const all = toData(parsed.data);
  const published = project.status === "published";
  const fields = Object.keys(all) as (keyof typeof all)[];
  const publicFields = published ? fields.filter((field) => !material.has(field)) : fields;
  const data = Object.fromEntries(publicFields.map((field) => [field, all[field]]));
  const detailsChanged = publicFields.some(
    (field) =>
      field !== "tagLinks" && JSON.stringify(project[field]) !== JSON.stringify(all[field]),
  );
  // What the search looks through, from the text as it will be stored.
  const searchText = searchTextOf({ ...project, ...data });
  let proposal: string | null | undefined;
  try {
    const saved = await db().$transaction(async (tx) => {
      const { count } = await tx.project.updateMany({
        where: {
          id: project.id,
          ownerId: project.ownerId,
          status: project.status,
          updatedAt: project.updatedAt,
        },
        data: { ...data, searchText, ...(published && detailsChanged && checkedProjectDetails()) },
      });
      if (count === 0) {
        return false;
      }
      if (published) {
        proposal = await saveProposal(tx, project, materialOf(all));
      }
      return true;
    }, patientTransaction);
    if (!saved) {
      return { error: "O projecto mudou. Actualize a página antes de guardar." };
    }
  } catch (error) {
    console.error("Could not save the project", error);
    return { error: UNKNOWN_ERROR };
  }
  // A warning only. If the lookup fails, saving has still worked.
  let similar: SimilarProject[] = [];
  try {
    similar = await similarProjects(
      project,
      linkFields.map((field) => all[field]),
      "owner",
    );
  } catch (error) {
    console.error("Could not look for projects with the same links", error);
  }
  return { done: true, proposal, similar };
}

export async function confirmProjectDetails(id: string): Promise<FormState> {
  const owner = await requireOnboardedUser();
  if (typeof id !== "string" || id.length > 64) {
    return { error: "Este projecto não existe ou não é seu." };
  }
  try {
    const updated = await db().project.updateMany({
      where: { id, ownerId: owner.id, status: "published" },
      data: checkedProjectDetails(),
    });
    if (updated.count === 0) {
      return { error: "Este projecto não está publicado ou não é seu." };
    }
  } catch (error) {
    console.error("Could not confirm the project details", error);
    return { error: UNKNOWN_ERROR };
  }
  refresh();
  return { done: true };
}

export interface SubmitState extends FormState {
  /** The step of the form with the first problem. */
  step?: number;
}

/** Sends the saved project for review. It must have everything a public page needs. */
export async function submitProject(id: string): Promise<SubmitState> {
  const { user, project } = await ownProject(id);
  if (!project) {
    return { error: "Este projecto não existe ou não é seu." };
  }
  if (!canSubmit(project.status)) {
    return { error: "Este projecto já foi enviado." };
  }
  const parsed = publishSchema.safeParse(toValues(project));
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf(parsed.error);
    const steps = Object.keys(fieldErrors).map((field) => fieldStep[field as ProjectField]);
    return {
      fieldErrors,
      step: Math.min(...steps),
      error: "Faltam respostas para enviar o projecto. Estão assinaladas no formulário.",
    };
  }
  const limited = await limitReached("project-submit", user.email);
  if (limited) {
    return { error: limited };
  }
  if (await accountIsHidden(user.id)) {
    return { error: HIDDEN_ACCOUNT_REFUSAL };
  }

  const [reviewOn, owner] = await Promise.all([
    reviewIsOn(),
    db().user.findUnique({ where: { id: user.id }, select: { trusted: true } }),
  ]);
  const waits = needsReview(reviewOn, owner?.trusted ?? false);
  const now = new Date();
  const submission = {
    status: waits ? "in-review" : "published",
    submittedAt: now,
    reviewNote: null,
    searchText: searchTextOf(project),
    // Without review the project goes public now. Its first date is never moved.
    ...(!waits && { publishedAt: project.publishedAt ?? now, ...checkedProjectDetails(now) }),
  };
  const where = {
    id: project.id,
    ownerId: user.id,
    status: project.status,
    updatedAt: project.updatedAt,
  };
  const stale = { error: "O projecto mudou. Actualize a página antes de enviar." };
  try {
    if (project.slug) {
      const { count } = await db().project.updateMany({ where, data: submission });
      if (count === 0) {
        return stale;
      }
    } else {
      // The address is fixed the first time the project is sent. Try until one is free.
      let saved = false;
      for (const slug of slugCandidates(project.name)) {
        try {
          const { count } = await db().project.updateMany({ where, data: { ...submission, slug } });
          if (count === 0) {
            return stale;
          }
          saved = true;
          break;
        } catch (error) {
          if (!isUniqueViolation(error)) {
            throw error;
          }
        }
      }
      if (!saved) {
        return {
          error: "Já há vários projectos com este nome. Mude-o um pouco e envie outra vez.",
        };
      }
    }
  } catch (error) {
    console.error("Could not submit the project", error);
    return { error: UNKNOWN_ERROR };
  }
  if (waits) {
    await projectQueued({ name: project.name }, user.id);
  } else {
    await awardPioneers();
  }
  redirect(`/projectos/meus?aviso=${waits ? "enviado" : "publicado"}`);
}

/** Takes a project out of the review queue, back to a draft that can be edited. */
export async function cancelSubmission(form: FormData): Promise<void> {
  const { project } = await ownProject(form.get("projectId"));
  if (project?.status === "in-review") {
    await db().project.updateMany({
      where: {
        id: project.id,
        ownerId: project.ownerId,
        status: project.status,
        updatedAt: project.updatedAt,
      },
      data: { status: "draft" },
    });
  }
  refresh();
}

/** Takes a published project off the public site. It can be sent for review again. */
export async function withdrawProject(form: FormData): Promise<void> {
  const { project } = await ownProject(form.get("projectId"));
  if (project?.status === "published") {
    await db().project.updateMany({
      where: {
        id: project.id,
        ownerId: project.ownerId,
        status: project.status,
        updatedAt: project.updatedAt,
      },
      data: { status: "withdrawn" },
    });
  }
  refresh();
}

/** Deletes a project that is not public nor waiting for review, with its images. */
export async function deleteProject(form: FormData): Promise<void> {
  const { project } = await ownProject(form.get("projectId"));
  if (project && canSubmit(project.status)) {
    const images = await db().projectImage.findMany({
      where: { projectId: project.id },
      select: { key: true },
    });
    const { count } = await db().project.deleteMany({
      where: {
        id: project.id,
        ownerId: project.ownerId,
        status: project.status,
        updatedAt: project.updatedAt,
      },
    });
    if (count > 0) {
      await deleteFiles([project.logoKey, ...images.map((image) => image.key)]);
    }
  }
  redirect("/projectos/meus");
}

export async function removeLogo(projectId: string): Promise<void> {
  const { project } = await ownProject(projectId);
  if (project?.logoKey && project.status !== "in-review" && project.status !== "hidden") {
    const { count } = await db().project.updateMany({
      where: {
        id: project.id,
        ownerId: project.ownerId,
        status: project.status,
        updatedAt: project.updatedAt,
      },
      data: { logoUrl: null, logoKey: null },
    });
    if (count > 0) {
      await deleteFiles([project.logoKey]);
    }
  }
  refresh();
}

async function editImage(
  imageId: string,
  edit: (
    tx: Prisma.TransactionClient,
    image: { id: string; projectId: string; key: string },
  ) => Promise<void>,
) {
  const user = await requireOnboardedUser();
  return db().$transaction(async (tx) => {
    const image = await tx.projectImage.findFirst({
      where: { id: imageId, project: { ownerId: user.id } },
      select: { id: true, projectId: true, key: true },
    });
    if (!image) {
      return null;
    }
    await lockProject(tx, image.projectId);
    const editable = await tx.projectImage.findFirst({
      where: {
        id: image.id,
        project: { ownerId: user.id, status: { notIn: ["in-review", "hidden"] } },
      },
      select: { id: true },
    });
    if (!editable) {
      return null;
    }
    await edit(tx, image);
    await tx.project.update({
      where: { id: image.projectId },
      data: { updatedAt: new Date() },
    });
    return image;
  }, patientTransaction);
}

export async function removeImage(imageId: string): Promise<void> {
  const image = await editImage(imageId, async (tx, image) => {
    await tx.projectImage.delete({ where: { id: image.id } });
  });
  if (image) {
    await deleteFiles([image.key]);
  }
  refresh();
}

/** Puts an image first: it becomes the cover and the picture shown when the page is shared. */
export async function makeCover(imageId: string): Promise<void> {
  await editImage(imageId, async (tx, image) => {
    const first = await tx.projectImage.aggregate({
      where: { projectId: image.projectId },
      _min: { position: true },
    });
    await tx.projectImage.update({
      where: { id: image.id },
      data: { position: (first._min.position ?? 0) - 1 },
    });
  });
  refresh();
}

/**
 * Names a creator of the project. The owner naming themselves is credited at
 * once; anyone else is invited, and the credit is public only if they accept.
 */
export async function addCredit(projectId: string, input: unknown): Promise<FormState> {
  const { user, project } = await ownProject(projectId);
  if (!project) {
    return { error: "Este projecto não existe ou não é seu." };
  }
  const parsed = creditSchema.safeParse(input);
  if (!parsed.success) {
    return { fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { username, role } = parsed.data;

  const target =
    username === ""
      ? { id: user.id, name: user.name, email: user.email }
      : await db()
          .profile.findUnique({
            where: { username },
            select: { user: { select: { id: true, name: true, email: true } } },
          })
          .then((profile) => profile?.user ?? null);
  if (!target) {
    return { fieldErrors: { username: "Não há ninguém na Plura com este nome de utilizador." } };
  }
  const isSelf = target.id === user.id;

  const existing = await db().projectCredit.findMany({
    where: { projectId: project.id },
    select: { userId: true },
  });
  if (existing.some((credit) => credit.userId === target.id)) {
    return { fieldErrors: { username: "Esta pessoa já está na lista." } };
  }
  if (existing.length >= MAX_CREDITS) {
    return { error: `Um projecto leva no máximo ${MAX_CREDITS} criadores.` };
  }
  if (!isSelf) {
    const limited = await limitReached("credit-invite", user.email);
    if (limited) {
      return { error: limited };
    }
  }

  try {
    await db().projectCredit.create({
      data: {
        projectId: project.id,
        userId: target.id,
        role,
        status: isSelf ? "accepted" : "pending",
        respondedAt: isSelf ? new Date() : null,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { fieldErrors: { username: "Esta pessoa já está na lista." } };
    }
    console.error("Could not add the credit", error);
    return { error: UNKNOWN_ERROR };
  }

  if (!isSelf) {
    await creditInvited(target.id, user.name, project.name || "um projecto");
    // The invitation is in the person's projects page either way: a failed email must not undo it.
    try {
      await sendEmail(
        creditInviteEmail(target, {
          from: user.name,
          project: project.name || "um projecto",
          role,
          url: `${env().BETTER_AUTH_URL}/projectos/meus`,
        }),
      );
    } catch (error) {
      console.error("Could not send the credit invitation", error);
    }
  }
  refresh();
  return { done: true };
}

/** Removes a credit. The owner of the project can, and so can the person credited. */
export async function removeCredit(form: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = form.get("creditId");
  if (typeof id === "string") {
    await db().projectCredit.deleteMany({
      where: { id, OR: [{ userId: user.id }, { project: { ownerId: user.id } }] },
    });
  }
  refresh();
}

/** Accepts or declines a credit. Only the person named can answer. */
export async function answerCredit(form: FormData): Promise<void> {
  const user = await requireOnboardedUser();
  const id = form.get("creditId");
  const answer = form.get("answer");
  if (typeof id === "string" && (answer === "accepted" || answer === "declined")) {
    const { count } = await db().projectCredit.updateMany({
      where: { id, userId: user.id, status: "pending" },
      data: { status: answer, respondedAt: new Date() },
    });
    if (count > 0) {
      await creditAnswered(id, answer === "accepted");
    }
  }
  refresh();
}
