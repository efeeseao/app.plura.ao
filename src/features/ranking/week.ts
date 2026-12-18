/*
 * The ranking week. It runs from Monday 00:00 to the next Monday 00:00 in
 * Luanda, which keeps the same offset from UTC all year: no summer time.
 */

import type { Locale } from "@/features/i18n/locale";

export const RANKING_TIME_ZONE = "Africa/Luanda";
export const RANKING_TIME_ZONE_LABEL = "hora de Luanda";
const OFFSET_MS = 3_600_000;
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

export interface Week {
  /** The ISO week, such as "2026-W51". */
  key: string;
  /** The first instant of the week. */
  start: Date;
  /** The first instant of the next week: the week holds everything before it. */
  end: Date;
}

/** The wall clock in Luanda, read through the UTC getters. */
const local = (instant: Date) => new Date(instant.getTime() + OFFSET_MS);

/** The Monday that opens the week of an instant, as an instant. */
function mondayOf(instant: Date): Date {
  const wall = local(instant);
  const sinceMonday = (wall.getUTCDay() + 6) % 7;
  const midnight = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate());
  return new Date(midnight - sinceMonday * DAY_MS - OFFSET_MS);
}

/** The ISO year and week number of the week that starts on a Monday. */
function isoOf(start: Date): { year: number; week: number } {
  // The ISO year of a week is the year of its Thursday.
  const thursday = new Date(local(start).getTime() + 3 * DAY_MS);
  const year = thursday.getUTCFullYear();
  const firstDay = Date.UTC(year, 0, 1);
  const week = Math.floor((thursday.getTime() - firstDay) / WEEK_MS) + 1;
  return { year, week };
}

function weekStarting(start: Date): Week {
  const { year, week } = isoOf(start);
  return {
    key: `${year}-W${String(week).padStart(2, "0")}`,
    start,
    end: new Date(start.getTime() + WEEK_MS),
  };
}

/** The week an instant falls in. */
export function weekOf(instant: Date): Week {
  return weekStarting(mondayOf(instant));
}

export function previousWeek(week: Week): Week {
  return weekStarting(new Date(week.start.getTime() - WEEK_MS));
}

export function nextWeek(week: Week): Week {
  return weekStarting(week.end);
}

/** The week behind a key such as "2026-W51", or null when it is not one. */
export function weekFromKey(key: string): Week | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(key);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const number = Number(match[2]);
  // The fourth of January is always in the first ISO week.
  const first = mondayOf(new Date(Date.UTC(year, 0, 4, 12)));
  const week = weekStarting(new Date(first.getTime() + (number - 1) * WEEK_MS));
  // A year has 52 or 53 weeks: "W53" of a short year is not a week.
  return week.key === key ? week : null;
}

/** The month an instant falls in, in Luanda, such as "2026-12". */
export function monthKeyOf(instant: Date): string {
  const wall = local(instant);
  return `${wall.getUTCFullYear()}-${String(wall.getUTCMonth() + 1).padStart(2, "0")}`;
}

const dayMonth = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  timeZone: RANKING_TIME_ZONE,
});
const dayMonthYear = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: RANKING_TIME_ZONE,
});

/** "Semana 51 de 2026". */
export function weekTitle(week: Week, locale: Locale = "pt"): string {
  const [year, number] = week.key.split("-W");
  if (locale === "en") {
    return `Week ${Number(number)}, ${year ?? ""}`;
  }
  return `Semana ${Number(number)} de ${year ?? ""}`;
}

/** "14 de dezembro a 20 de dezembro de 2026": the first and the last day of the week. */
export function weekDates(week: Week, locale: Locale = "pt"): string {
  const lastDay = new Date(week.end.getTime() - DAY_MS);
  if (locale === "en") {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: RANKING_TIME_ZONE,
    }).formatRange(week.start, lastDay);
  }
  return `${dayMonth.format(week.start)} a ${dayMonthYear.format(lastDay)}`;
}

/** How long until the week closes: "3 dias", "5 horas", "20 minutos". */
export function timeLeft(week: Week, now: Date, locale: Locale = "pt"): string {
  const left = Math.max(0, week.end.getTime() - now.getTime());
  const days = Math.floor(left / DAY_MS);
  if (days >= 1) {
    if (locale === "en") {
      return days === 1 ? "1 day" : `${days} days`;
    }
    return days === 1 ? "1 dia" : `${days} dias`;
  }
  const hours = Math.floor(left / 3_600_000);
  if (hours >= 1) {
    if (locale === "en") {
      return hours === 1 ? "1 hour" : `${hours} hours`;
    }
    return hours === 1 ? "1 hora" : `${hours} horas`;
  }
  const minutes = Math.max(1, Math.floor(left / 60_000));
  if (locale === "en") {
    return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  }
  return minutes === 1 ? "1 minuto" : `${minutes} minutos`;
}
