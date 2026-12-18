import "server-only";

import { type Slot } from "@/features/promotions/rules";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";

const shown = {
  id: true,
  slot: true,
  sponsored: true,
  advertiser: true,
  title: true,
  text: true,
  cta: true,
  url: true,
  imageUrl: true,
} as const;

/** The promotions of one space that are on air at this instant, in the order the team gave them. */
export async function runningPromotions(slot: Slot, now: Date) {
  return db().promotion.findMany({
    where: {
      slot,
      active: true,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    take: 12,
    select: shown,
  });
}

export type PromotionView = Awaited<ReturnType<typeof runningPromotions>>[number];

const sponsorShown = { id: true, name: true, url: true, logoUrl: true, category: true } as const;

/** The sponsors of the platform as a whole. */
export async function platformSponsors() {
  return db().sponsor.findMany({
    where: { active: true, category: null },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    take: 24,
    select: sponsorShown,
  });
}

/** The sponsors of one category. */
export async function categorySponsors(category: string) {
  return db().sponsor.findMany({
    where: { active: true, category },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    take: 6,
    select: sponsorShown,
  });
}

/** Every active sponsor, of the platform first. */
export async function allSponsors(platformPage: number, categoryPage: number) {
  const sponsors = db().sponsor;
  const orderBy = [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }] as const;
  const platformWhere = { active: true, category: null };
  const categoryWhere = { active: true, category: { not: null } };
  const [platform, categories] = await Promise.all([
    paginate(
      platformPage,
      () => sponsors.count({ where: platformWhere }),
      (window) =>
        sponsors.findMany({
          ...window,
          where: platformWhere,
          orderBy: [...orderBy],
          select: sponsorShown,
        }),
    ),
    paginate(
      categoryPage,
      () => sponsors.count({ where: categoryWhere }),
      (window) =>
        sponsors.findMany({
          ...window,
          where: categoryWhere,
          orderBy: [...orderBy],
          select: sponsorShown,
        }),
    ),
  ]);
  return { platform, categories };
}

export type SponsorView = Awaited<ReturnType<typeof platformSponsors>>[number];

export interface HitTotals {
  week: number;
  month: number;
  total: number;
}

export interface Reach {
  views: HitTotals;
  clicks: HitTotals;
}

const noReach = (): Reach => ({
  views: { week: 0, month: 0, total: 0 },
  clicks: { week: 0, month: 0, total: 0 },
});

/** How many people saw and clicked each promotion and sponsor. `since` are day keys. */
export async function reachOf(
  targetIds: string[],
  since: { week: string; month: string },
): Promise<Map<string, Reach>> {
  if (targetIds.length === 0) {
    return new Map();
  }
  const targets = { targetId: { in: targetIds } };
  const [all, month, week] = await Promise.all([
    db().promotionHit.groupBy({ by: ["targetId", "kind"], where: targets, _count: { _all: true } }),
    db().promotionHit.groupBy({
      by: ["targetId", "kind"],
      where: { ...targets, day: { gte: since.month } },
      _count: { _all: true },
    }),
    db().promotionHit.groupBy({
      by: ["targetId", "kind"],
      where: { ...targets, day: { gte: since.week } },
      _count: { _all: true },
    }),
  ]);
  const reach = new Map<string, Reach>();
  const add = (rows: typeof all, period: keyof HitTotals) => {
    for (const row of rows) {
      const entry = reach.get(row.targetId) ?? noReach();
      entry[row.kind === "click" ? "clicks" : "views"][period] = row._count._all;
      reach.set(row.targetId, entry);
    }
  };
  add(all, "total");
  add(month, "month");
  add(week, "week");
  return reach;
}

export { noReach };

/** Everything the team manages, newest first. */
export async function adminPromotions(promotionPage: number, sponsorPage: number) {
  const database = db();
  const [promotions, sponsors] = await Promise.all([
    paginate(
      promotionPage,
      () => database.promotion.count(),
      (window) =>
        database.promotion.findMany({
          ...window,
          orderBy: [{ slot: "asc" }, { position: "asc" }, { createdAt: "desc" }, { id: "desc" }],
        }),
    ),
    paginate(
      sponsorPage,
      () => database.sponsor.count(),
      (window) =>
        database.sponsor.findMany({
          ...window,
          orderBy: [{ position: "asc" }, { createdAt: "desc" }, { id: "desc" }],
        }),
    ),
  ]);
  return { promotions, sponsors };
}
