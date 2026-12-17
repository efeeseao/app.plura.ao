import "server-only";

import { type Slot } from "@/features/promotions/rules";
import { db } from "@/lib/db";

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
export async function allSponsors() {
  return db().sponsor.findMany({
    where: { active: true },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    take: 100,
    select: sponsorShown,
  });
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
export async function reachOf(since: { week: string; month: string }): Promise<Map<string, Reach>> {
  const [all, month, week] = await Promise.all([
    db().promotionHit.groupBy({ by: ["targetId", "kind"], _count: { _all: true } }),
    db().promotionHit.groupBy({
      by: ["targetId", "kind"],
      where: { day: { gte: since.month } },
      _count: { _all: true },
    }),
    db().promotionHit.groupBy({
      by: ["targetId", "kind"],
      where: { day: { gte: since.week } },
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
export async function adminPromotions() {
  const [promotions, sponsors] = await Promise.all([
    db().promotion.findMany({
      orderBy: [{ slot: "asc" }, { position: "asc" }, { createdAt: "desc" }],
    }),
    db().sponsor.findMany({ orderBy: [{ position: "asc" }, { createdAt: "desc" }] }),
  ]);
  return { promotions, sponsors };
}
