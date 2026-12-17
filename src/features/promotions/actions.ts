"use server";

import { refresh } from "next/cache";

import { record } from "@/features/admin/audit";
import { deleteFiles } from "@/features/projects/storage";
import {
  endOfDay,
  fieldErrors,
  promotionSchema,
  slotLabel,
  sponsorSchema,
  startOfDay,
} from "@/features/promotions/rules";
import { categoryName } from "@/lib/categories";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export interface PromotionState {
  /** The first problem of each field. */
  errors?: Record<string, string>;
  error?: string;
  done?: string;
}

const NOT_ALLOWED = "Não tem permissão para esta acção.";
const FAILED = "Não foi possível concluir. Tente outra vez.";

/** Publicity is the administration's alone: moderators do not manage it. */
async function admin() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

async function run(label: string, work: () => Promise<PromotionState>): Promise<PromotionState> {
  try {
    const state = await work();
    if (!state.error && !state.errors) {
      refresh();
    }
    return state;
  } catch (error) {
    console.error(`Promotions: could not ${label}`, error);
    return { error: FAILED };
  }
}

/** Creates a promotion, or changes the one whose id comes with the form. */
export async function savePromotion(_: PromotionState, form: FormData): Promise<PromotionState> {
  const actor = await admin();
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const parsed = promotionSchema.safeParse({
    slot: text(form, "slot"),
    sponsored: form.get("sponsored") === "on",
    advertiser: text(form, "advertiser"),
    title: text(form, "title"),
    text: text(form, "text"),
    cta: text(form, "cta"),
    url: text(form, "url"),
    imageUrl: text(form, "imageUrl"),
    imageKey: text(form, "imageKey"),
    startsOn: text(form, "startsOn"),
    endsOn: text(form, "endsOn"),
    position: text(form, "position") || "0",
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }
  const { startsOn, endsOn, imageKey, ...values } = parsed.data;
  const id = text(form, "id");
  const data = {
    ...values,
    imageKey: values.imageUrl && imageKey ? imageKey : null,
    startsAt: startOfDay(startsOn),
    endsAt: endsOn ? endOfDay(endsOn) : null,
  };
  const label = `"${values.title}" (${slotLabel(values.slot)})`;
  return run("save a promotion", async () => {
    if (!id) {
      await db().$transaction(async (tx) => {
        const created = await tx.promotion.create({ data });
        await record(tx, actor, {
          action: "promotion.created",
          targetType: "promotion",
          targetId: created.id,
          targetLabel: label,
        });
      });
      return { done: "Publicidade criada." };
    }
    const before = await db().promotion.findUnique({ where: { id }, select: { imageKey: true } });
    if (!before) {
      return { error: "Esta publicidade já não existe." };
    }
    await db().$transaction(async (tx) => {
      await tx.promotion.update({ where: { id }, data });
      await record(tx, actor, {
        action: "promotion.updated",
        targetType: "promotion",
        targetId: id,
        targetLabel: label,
      });
    });
    if (before.imageKey && before.imageKey !== data.imageKey) {
      await deleteFiles([before.imageKey]);
    }
    return { done: "Alterações guardadas." };
  });
}

/** Pauses a promotion or puts it back on air. Its dates stay as they are. */
export async function setPromotionActive(
  _: PromotionState,
  form: FormData,
): Promise<PromotionState> {
  const actor = await admin();
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = text(form, "id");
  const active = form.get("active") === "true";
  return run("pause a promotion", async () => {
    const found = await db().promotion.findUnique({ where: { id } });
    if (!found) {
      return { error: "Esta publicidade já não existe." };
    }
    await db().$transaction(async (tx) => {
      await tx.promotion.update({ where: { id }, data: { active } });
      await record(tx, actor, {
        action: active ? "promotion.resumed" : "promotion.paused",
        targetType: "promotion",
        targetId: id,
        targetLabel: `"${found.title}" (${slotLabel(found.slot)})`,
      });
    });
    return { done: active ? "Publicidade retomada." : "Publicidade em pausa." };
  });
}

export async function deletePromotion(_: PromotionState, form: FormData): Promise<PromotionState> {
  const actor = await admin();
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = text(form, "id");
  return run("delete a promotion", async () => {
    const found = await db().promotion.findUnique({ where: { id } });
    if (!found) {
      return { error: "Esta publicidade já não existe." };
    }
    await db().$transaction(async (tx) => {
      await tx.promotion.delete({ where: { id } });
      await tx.promotionHit.deleteMany({ where: { targetId: id } });
      await record(tx, actor, {
        action: "promotion.deleted",
        targetType: "promotion",
        targetId: id,
        targetLabel: `"${found.title}" (${slotLabel(found.slot)})`,
      });
    });
    await deleteFiles([found.imageKey]);
    return { done: "Publicidade apagada." };
  });
}

/** Adds a sponsor, or changes the one whose id comes with the form. */
export async function saveSponsor(_: PromotionState, form: FormData): Promise<PromotionState> {
  const actor = await admin();
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const parsed = sponsorSchema.safeParse({
    name: text(form, "name"),
    url: text(form, "url"),
    logoUrl: text(form, "logoUrl"),
    logoKey: text(form, "logoKey"),
    category: text(form, "category"),
    position: text(form, "position") || "0",
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }
  const { logoKey, category, ...values } = parsed.data;
  const id = text(form, "id");
  const data = {
    ...values,
    category: category || null,
    logoKey: values.logoUrl && logoKey ? logoKey : null,
  };
  const label = category ? `${values.name} (${categoryName(category) ?? category})` : values.name;
  return run("save a sponsor", async () => {
    if (!id) {
      await db().$transaction(async (tx) => {
        const created = await tx.sponsor.create({ data });
        await record(tx, actor, {
          action: "sponsor.created",
          targetType: "sponsor",
          targetId: created.id,
          targetLabel: label,
        });
      });
      return { done: "Patrocinador adicionado." };
    }
    const before = await db().sponsor.findUnique({ where: { id }, select: { logoKey: true } });
    if (!before) {
      return { error: "Este patrocinador já não existe." };
    }
    await db().$transaction(async (tx) => {
      await tx.sponsor.update({ where: { id }, data });
      await record(tx, actor, {
        action: "sponsor.updated",
        targetType: "sponsor",
        targetId: id,
        targetLabel: label,
      });
    });
    if (before.logoKey && before.logoKey !== data.logoKey) {
      await deleteFiles([before.logoKey]);
    }
    return { done: "Alterações guardadas." };
  });
}

export async function deleteSponsor(_: PromotionState, form: FormData): Promise<PromotionState> {
  const actor = await admin();
  if (!actor) {
    return { error: NOT_ALLOWED };
  }
  const id = text(form, "id");
  return run("delete a sponsor", async () => {
    const found = await db().sponsor.findUnique({ where: { id } });
    if (!found) {
      return { error: "Este patrocinador já não existe." };
    }
    await db().$transaction(async (tx) => {
      await tx.sponsor.delete({ where: { id } });
      await tx.promotionHit.deleteMany({ where: { targetId: id } });
      await record(tx, actor, {
        action: "sponsor.deleted",
        targetType: "sponsor",
        targetId: id,
        targetLabel: found.name,
      });
    });
    await deleteFiles([found.logoKey]);
    return { done: "Patrocinador retirado." };
  });
}
