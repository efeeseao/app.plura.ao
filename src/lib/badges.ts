/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * packages/shared/src/badge-schema.ts, AGPL-3.0-only. See NOTICE.md.
 */

/**
 * The catalog of badges a person can earn. Code is the source of truth: every
 * badge is declared here and drawn by `BadgeMedal`, keyed by the same string.
 */
export const badgeKeyValues = [
  "founder",
  "founding-gold",
  "founding-silver",
  "founding-stone",
  "maintainer",
] as const;

export type BadgeKey = (typeof badgeKeyValues)[number];

export interface BadgeDefinition {
  key: BadgeKey;
  name: string;
  /** Material or theme, shown under the name. */
  material: string;
  description: string;
  /** `automatic` badges follow a rule (the order someone joined); `manual` ones are granted by staff. */
  awardMode: "automatic" | "manual";
  /** Lower comes first wherever badges are listed. */
  sortOrder: number;
}

export const badgeCatalog: Record<BadgeKey, BadgeDefinition> = {
  founder: {
    key: "founder",
    name: "Fundador",
    material: "Diamante",
    description: "Uma peça única para quem fundou a Plura.",
    awardMode: "manual",
    sortOrder: 10,
  },
  maintainer: {
    key: "maintainer",
    name: "Maintainer",
    material: "Esmeralda",
    description: "Mantém o código aberto da Plura.",
    awardMode: "manual",
    sortOrder: 20,
  },
  "founding-gold": {
    key: "founding-gold",
    name: "Primeiros 10",
    material: "Ouro",
    description: "O primeiro círculo de pessoas que acreditou na Plura.",
    awardMode: "automatic",
    sortOrder: 30,
  },
  "founding-silver": {
    key: "founding-silver",
    name: "Primeiros 50",
    material: "Prata",
    description: "A comunidade inicial enquanto ainda era pequena.",
    awardMode: "automatic",
    sortOrder: 40,
  },
  "founding-stone": {
    key: "founding-stone",
    name: "Primeiros 100",
    material: "Pedra negra",
    description: "Uma base sólida, inspirada nas Pedras Negras de Pungo Andongo.",
    awardMode: "automatic",
    sortOrder: 50,
  },
};

export const badgeDefinitions = Object.values(badgeCatalog).sort(
  (a, b) => a.sortOrder - b.sortOrder,
);

/**
 * The founding-member badge someone earns for the order in which they joined.
 * Member #1 earns none automatically: the diamond `founder` badge is granted
 * by staff.
 */
export function foundingBadgeFor(membershipNumber: number): BadgeKey | null {
  if (membershipNumber < 2) {
    return null;
  }
  if (membershipNumber <= 10) {
    return "founding-gold";
  }
  if (membershipNumber <= 50) {
    return "founding-silver";
  }
  if (membershipNumber <= 100) {
    return "founding-stone";
  }
  return null;
}

/** Whether a stored or received value names a badge of the catalogue. */
export function isBadgeKey(value: unknown): value is BadgeKey {
  return badgeKeyValues.some((key) => key === value);
}

/** The choice of showing no badge beside the name. */
export const NO_BADGE = "none";

/** What a person may choose to show beside their name: one of the badges, or none. */
export function isBadgeChoice(value: unknown): value is BadgeKey | typeof NO_BADGE {
  return value === NO_BADGE || isBadgeKey(value);
}

/** The badges only the team gives. The others follow the order of arrival. */
export const manualBadges = badgeDefinitions.filter((badge) => badge.awardMode === "manual");

export const profileVerification = { key: "verified", name: "Perfil verificado" } as const;

export function isProfileVerified(badges: readonly { badgeKey: string }[]): boolean {
  return badges.some(({ badgeKey }) => badgeKey === profileVerification.key);
}

/** The badges someone holds, known ones only, the highest first. */
export function heldBadges(keys: readonly string[]): BadgeKey[] {
  return badgeDefinitions.map((badge) => badge.key).filter((key) => keys.includes(key));
}

/**
 * The one badge shown beside a person's name. Their choice when they still
 * hold it, nothing when they chose none, and otherwise the highest they hold:
 * a choice that was taken away never leaves the name pointing at nothing.
 */
export function shownBadge(
  keys: readonly string[],
  choice: string | null | undefined,
): BadgeKey | null {
  if (choice === NO_BADGE) {
    return null;
  }
  const held = heldBadges(keys);
  return held.find((key) => key === choice) ?? held[0] ?? null;
}

/** The same, from a person as the database gives them. */
export function shownBadgeOf(person: {
  badges: readonly { badgeKey: string }[];
  profile: { shownBadge: string | null } | null;
}): BadgeKey | null {
  return shownBadge(
    person.badges.map((badge) => badge.badgeKey),
    person.profile?.shownBadge,
  );
}
