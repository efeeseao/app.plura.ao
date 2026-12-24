import type { RateLimitRule } from "@/lib/rate-limit";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

export type LimitedAction =
  | "sign-in"
  | "sign-up"
  | "request-reset"
  | "reset-password"
  | "provider"
  | "provider-link"
  | "staff-mfa"
  | "change-password"
  | "delete-account"
  | "avatar-upload"
  | "project-create"
  | "project-submit"
  | "project-upload"
  | "credit-invite"
  | "project-vote"
  | "project-rating"
  | "comment-create"
  | "comment-vote"
  | "comment-report"
  | "report-create"
  | "revision-submit"
  | "announcement-submit"
  | "announcement-support"
  | "metric-record"
  | "favorite-set"
  | "feature-request";

interface ActionLimits {
  /** Attempts for one email from one address: someone mistyping their own password. */
  pair?: RateLimitRule;
  /** Attempts for one email from anywhere: guessing spread across many addresses. */
  email?: RateLimitRule;
  /** Attempts from one address for any email: one machine trying many accounts. */
  ip: RateLimitRule;
}

/**
 * How many attempts each action allows. Emails count too, not only sign-ins:
 * without a limit, the sign-up and reset forms could be used to flood
 * someone's inbox.
 */
export const limits: Record<LimitedAction, ActionLimits> = {
  "sign-in": {
    pair: { window: 15 * MINUTE, max: 8 },
    email: { window: 15 * MINUTE, max: 30 },
    ip: { window: 15 * MINUTE, max: 40 },
  },
  "sign-up": { email: { window: HOUR, max: 5 }, ip: { window: HOUR, max: 10 } },
  "request-reset": { email: { window: HOUR, max: 3 }, ip: { window: HOUR, max: 10 } },
  "reset-password": { ip: { window: HOUR, max: 10 } },
  provider: { ip: { window: 15 * MINUTE, max: 40 } },
  // These need a session, so the email is the account's own.
  "staff-mfa": { email: { window: 10 * MINUTE, max: 8 }, ip: { window: 10 * MINUTE, max: 30 } },
  "provider-link": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 40 } },
  "change-password": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 30 } },
  "delete-account": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 30 } },
  "avatar-upload": { email: { window: HOUR, max: 20 }, ip: { window: HOUR, max: 60 } },
  "project-create": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 30 } },
  "project-submit": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 30 } },
  "project-upload": { email: { window: HOUR, max: 60 }, ip: { window: HOUR, max: 120 } },
  // Each invitation sends an email to someone else.
  "credit-invite": { email: { window: HOUR, max: 20 }, ip: { window: HOUR, max: 40 } },
  // Generous for a person changing their mind, far too slow for a script.
  // A conversation, not a flood: also what keeps the notification emails few.
  "comment-create": {
    email: { window: 10 * MINUTE, max: 15 },
    ip: { window: 10 * MINUTE, max: 40 },
  },
  "comment-vote": {
    email: { window: 10 * MINUTE, max: 120 },
    ip: { window: 10 * MINUTE, max: 300 },
  },
  "comment-report": { email: { window: HOUR, max: 20 }, ip: { window: HOUR, max: 40 } },
  "report-create": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 30 } },
  "revision-submit": { email: { window: HOUR, max: 10 }, ip: { window: HOUR, max: 30 } },
  "announcement-submit": { email: { window: HOUR, max: 6 }, ip: { window: HOUR, max: 20 } },
  "announcement-support": {
    email: { window: 10 * MINUTE, max: 120 },
    ip: { window: 10 * MINUTE, max: 300 },
  },
  // A page with every link clicked is eight records: room for a shared network.
  "metric-record": {
    email: { window: 10 * MINUTE, max: 240 },
    ip: { window: 10 * MINUTE, max: 600 },
  },
  "favorite-set": {
    email: { window: 10 * MINUTE, max: 120 },
    ip: { window: 10 * MINUTE, max: 300 },
  },
  "feature-request": { email: { window: HOUR, max: 6 }, ip: { window: HOUR, max: 20 } },
  "project-vote": {
    email: { window: 10 * MINUTE, max: 120 },
    ip: { window: 10 * MINUTE, max: 300 },
  },
  "project-rating": {
    email: { window: 10 * MINUTE, max: 60 },
    ip: { window: 10 * MINUTE, max: 180 },
  },
};

/** The counters one attempt is recorded against. Without a known address, only the email ones. */
export function limitKeys(
  action: LimitedAction,
  who: { email?: string; ip: string | null },
): { key: string; rule: RateLimitRule }[] {
  const { pair, email, ip } = limits[action];
  const keys: { key: string; rule: RateLimitRule }[] = [];
  if (who.ip) {
    keys.push({ key: `${action}:ip:${who.ip}`, rule: ip });
  }
  if (who.email && email) {
    keys.push({ key: `${action}:email:${who.email}`, rule: email });
  }
  if (who.email && who.ip && pair) {
    keys.push({ key: `${action}:pair:${who.email}:${who.ip}`, rule: pair });
  }
  return keys;
}

/** "Too many attempts", with the wait rounded up to whole minutes. */
export function tooManyAttemptsMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / MINUTE);
  const wait = minutes <= 1 ? "1 minuto" : `${minutes} minutos`;
  return `Demasiadas tentativas. Tente outra vez daqui a ${wait}.`;
}
