/*
 * Adapted from Hub Digital (https://github.com/NunoLima10/hubdigital),
 * packages/shared/src/project-badge-schema.ts, AGPL-3.0-only. See NOTICE.md.
 */

import { z } from "zod";

/**
 * Project achievements ("conquistas"). They are the project's own record and
 * appear on the project page, never next to a person. The art is
 * `ProjectPlaque`, keyed by the same strings.
 */
export const projectBadgeKeyValues = [
  "weekly-top-1",
  "weekly-top-3",
  "weekly-top-10",
  "upvotes-10",
  "upvotes-50",
  "upvotes-100",
  "upvotes-500",
  "staff-pick",
  "project-of-month",
  "pioneer",
] as const;

export type ProjectBadgeKey = (typeof projectBadgeKeyValues)[number];

/**
 * What an award is tied to: one ISO week (`2026-W46`), one calendar month
 * (`2026-11`), or nothing for a badge a project earns once.
 */
export type ProjectBadgePeriodKind = "week" | "month" | null;

export interface ProjectBadgeDefinition {
  key: ProjectBadgeKey;
  name: string;
  description: string;
  /** Automatic badges follow a rule; manual ones are granted by staff. */
  awardMode: "automatic" | "manual";
  period: ProjectBadgePeriodKind;
  /** Lower comes first on the project page. */
  sortOrder: number;
}

/** Fewest upvotes a project needs at the weekly close to earn a ranking plaque. */
export const WEEKLY_BADGE_MIN_UPVOTES = 5;

/** The first projects published on Plura earn the pioneer plaque, numbered. */
export const PIONEER_PROJECT_LIMIT = 100;

export const upvoteMilestones = [
  { key: "upvotes-10", threshold: 10 },
  { key: "upvotes-50", threshold: 50 },
  { key: "upvotes-100", threshold: 100 },
  { key: "upvotes-500", threshold: 500 },
] as const satisfies readonly { key: ProjectBadgeKey; threshold: number }[];

export const projectBadgeCatalog: Record<ProjectBadgeKey, ProjectBadgeDefinition> = {
  "weekly-top-1": {
    key: "weekly-top-1",
    name: "1º da semana",
    description: "Primeiro lugar no fecho do ranking semanal.",
    awardMode: "automatic",
    period: "week",
    sortOrder: 10,
  },
  "project-of-month": {
    key: "project-of-month",
    name: "Projecto do mês",
    description: "Escolhido pela equipa como o projecto do mês.",
    awardMode: "manual",
    period: "month",
    sortOrder: 20,
  },
  "staff-pick": {
    key: "staff-pick",
    name: "Escolha da equipa",
    description: "Destacado pela equipa da Plura.",
    awardMode: "manual",
    period: null,
    sortOrder: 30,
  },
  "weekly-top-3": {
    key: "weekly-top-3",
    name: "Top 3 da semana",
    description: "2º ou 3º lugar no fecho do ranking semanal.",
    awardMode: "automatic",
    period: "week",
    sortOrder: 40,
  },
  "weekly-top-10": {
    key: "weekly-top-10",
    name: "Top 10 da semana",
    description: "Do 4º ao 10º lugar no fecho do ranking semanal.",
    awardMode: "automatic",
    period: "week",
    sortOrder: 50,
  },
  "upvotes-500": {
    key: "upvotes-500",
    name: "500 apoios",
    description: "Chegou aos 500 apoios.",
    awardMode: "automatic",
    period: null,
    sortOrder: 60,
  },
  "upvotes-100": {
    key: "upvotes-100",
    name: "100 apoios",
    description: "Chegou aos 100 apoios.",
    awardMode: "automatic",
    period: null,
    sortOrder: 70,
  },
  "upvotes-50": {
    key: "upvotes-50",
    name: "50 apoios",
    description: "Chegou aos 50 apoios.",
    awardMode: "automatic",
    period: null,
    sortOrder: 80,
  },
  "upvotes-10": {
    key: "upvotes-10",
    name: "10 apoios",
    description: "Chegou aos primeiros 10 apoios.",
    awardMode: "automatic",
    period: null,
    sortOrder: 90,
  },
  pioneer: {
    key: "pioneer",
    name: "Pioneiro",
    description: `Um dos primeiros ${PIONEER_PROJECT_LIMIT} projectos publicados na Plura.`,
    awardMode: "automatic",
    period: null,
    sortOrder: 100,
  },
};

/** The weekly plaque for a closing place, or null outside the top 10. */
export function weeklyBadgeFor(rank: number): ProjectBadgeKey | null {
  if (rank < 1) {
    return null;
  }
  if (rank === 1) {
    return "weekly-top-1";
  }
  if (rank <= 3) {
    return "weekly-top-3";
  }
  if (rank <= 10) {
    return "weekly-top-10";
  }
  return null;
}

export const projectBadgeKeySchema = z.enum(projectBadgeKeyValues);

export type ProjectBadgeMark = Pick<ProjectBadgeAward, "key" | "period" | "rank">;

/** One award, with enough of the project to celebrate it. */
export interface ProjectBadgeAward {
  key: ProjectBadgeKey;
  /** `2026-W46` for weekly plaques, `2026-11` for project of the month. */
  period: string | null;
  /** The closing place for weekly plaques; the launch order for pioneer. */
  rank: number | null;
  project: { name: string; logoUrl: string | null };
}

/** A believable award for each plaque, on a made-up project (previews only). */
export function sampleProjectBadgeAward(key: ProjectBadgeKey): ProjectBadgeAward {
  const kind = projectBadgeCatalog[key].period;
  const ranks: Partial<Record<ProjectBadgeKey, number>> = {
    "weekly-top-1": 1,
    "weekly-top-3": 2,
    "weekly-top-10": 7,
    pioneer: 12,
  };
  return {
    key,
    period: kind === "week" ? "2026-W46" : kind === "month" ? "2026-11" : null,
    rank: ranks[key] ?? null,
    project: { name: "Kitanda Digital", logoUrl: null },
  };
}
