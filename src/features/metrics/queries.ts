import "server-only";

import { io } from "next/cache";

import { dayKeyOf, lastDays, metricLinks } from "@/features/metrics/rules";
import { db } from "@/lib/db";

export interface Totals {
  week: number;
  month: number;
  total: number;
}

/** Visits and clicks of the last 7 days for each of these projects. */
export async function weekSummaries(
  projectIds: string[],
): Promise<Map<string, { visits: number; clicks: number }>> {
  const summaries = new Map<string, { visits: number; clicks: number }>();
  if (projectIds.length === 0) {
    return summaries;
  }
  const since = lastDays(dayKeyOf(new Date()), 7)[0] ?? "";
  const where = { projectId: { in: projectIds }, day: { gte: since } };
  const [visits, clicks] = await Promise.all([
    db().projectVisit.groupBy({ by: ["projectId"], where, _count: { _all: true } }),
    db().projectClick.groupBy({ by: ["projectId"], where, _count: { _all: true } }),
  ]);
  for (const id of projectIds) {
    summaries.set(id, { visits: 0, clicks: 0 });
  }
  for (const row of visits) {
    summaries.set(row.projectId, { visits: row._count._all, clicks: 0 });
  }
  for (const row of clicks) {
    const summary = summaries.get(row.projectId);
    if (summary) {
      summary.clicks = row._count._all;
    }
  }
  return summaries;
}

/** Everything the owner sees about one project. */
export async function projectMetrics(projectId: string) {
  const days = lastDays(dayKeyOf(new Date()), 30);
  const monthStart = days[0] ?? "";
  const weekStart = days.at(-7) ?? "";
  const recent = { projectId, day: { gte: monthStart } };
  const [visitDays, visitTotal, clickDays, clickTotals, sources] = await Promise.all([
    db().projectVisit.groupBy({ by: ["day"], where: recent, _count: { _all: true } }),
    db().projectVisit.count({ where: { projectId } }),
    db().projectClick.groupBy({ by: ["link", "day"], where: recent, _count: { _all: true } }),
    db().projectClick.groupBy({ by: ["link"], where: { projectId }, _count: { _all: true } }),
    db().projectVisit.groupBy({ by: ["source"], where: recent, _count: { _all: true } }),
  ]);

  const perDay = new Map(visitDays.map((row) => [row.day, row._count._all]));
  const daily = days.map((day) => ({ day, visits: perDay.get(day) ?? 0 }));
  const sum = (items: { day: string; count: number }[], since: string) =>
    items.reduce((total, item) => total + (item.day >= since ? item.count : 0), 0);

  const visitRows = daily.map((item) => ({ day: item.day, count: item.visits }));
  const visits: Totals = {
    week: sum(visitRows, weekStart),
    month: sum(visitRows, monthStart),
    total: visitTotal,
  };
  const links = metricLinks.map((link) => {
    const rows = clickDays
      .filter((row) => row.link === link.key)
      .map((row) => ({ day: row.day, count: row._count._all }));
    const totals: Totals = {
      week: sum(rows, weekStart),
      month: sum(rows, monthStart),
      total: clickTotals.find((row) => row.link === link.key)?._count._all ?? 0,
    };
    return { key: link.key, label: link.label, ...totals };
  });
  const clicks: Totals = {
    week: links.reduce((total, link) => total + link.week, 0),
    month: links.reduce((total, link) => total + link.month, 0),
    total: links.reduce((total, link) => total + link.total, 0),
  };
  return {
    visits,
    clicks,
    daily,
    links,
    sources: sources
      .map((row) => ({ source: row.source, visits: row._count._all }))
      .sort((a, b) => b.visits - a.visits || a.source.localeCompare(b.source)),
  };
}

export type ProjectMetrics = Awaited<ReturnType<typeof projectMetrics>>;

export async function publicTraffic() {
  await io();
  const rows = await db().siteVisit.groupBy({ by: ["country"], _count: { _all: true } });
  return {
    visits: rows.reduce((total, row) => total + row._count._all, 0),
    countries: rows.filter((row) => row.country !== null).length,
  };
}

/** Visits and clicks across every project, for the team's summary. */
export async function platformTraffic() {
  const days = lastDays(dayKeyOf(new Date()), 30);
  const month = { day: { gte: days[0] ?? "" } };
  const week = { day: { gte: days.at(-7) ?? "" } };
  const [visitsWeek, visitsMonth, clicksWeek, clicksMonth] = await Promise.all([
    db().projectVisit.count({ where: week }),
    db().projectVisit.count({ where: month }),
    db().projectClick.count({ where: week }),
    db().projectClick.count({ where: month }),
  ]);
  return {
    visits: { week: visitsWeek, month: visitsMonth },
    clicks: { week: clicksWeek, month: clicksMonth },
  };
}
