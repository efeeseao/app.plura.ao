// When the site opens to everyone. Until then only the team gets in, and
// everyone else sees the countdown. Nothing here reads a clock or a database.

/** What the setting holds when the team opened the site ahead of the date. */
export const OPEN_NOW = "open";

/** A moment written as text, or nothing when the text is not one. */
export function parseMoment(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * The moment the site opens, or nothing when it is open already. What the
 * team set in the administration wins; the environment is what holds before
 * anyone has, so that a first deploy does not open the site by accident.
 */
export function resolveLaunch(
  setting: string | null | undefined,
  environment: string | null | undefined,
): Date | null {
  if (setting === OPEN_NOW) {
    return null;
  }
  return parseMoment(setting) ?? parseMoment(environment);
}

/** Whether the site is still closed to everyone but the team. */
export function isBeforeLaunch(launch: Date | null, now: Date): boolean {
  return launch !== null && now.getTime() < launch.getTime();
}

/** What is left until a moment, in the parts a countdown shows. Never negative. */
export function countdownParts(milliseconds: number) {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

// Luanda keeps the same hour all year: one hour ahead of UTC.
const LUANDA_OFFSET_MS = 60 * 60 * 1000;

/** "2027-01-15T09:00", as a date and time field gives it, read as Luanda time. */
export function fromLuandaInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : new Date(date.getTime() - LUANDA_OFFSET_MS);
}

/** A moment as a date and time field takes it, in Luanda time. */
export function toLuandaInput(date: Date): string {
  return new Date(date.getTime() + LUANDA_OFFSET_MS).toISOString().slice(0, 16);
}

/** "15 de janeiro de 2027 às 09:00", in Luanda time. */
export function luandaLabel(date: Date, locale = "pt-PT"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Luanda",
  }).format(date);
}
