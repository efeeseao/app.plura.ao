import "server-only";

import { io } from "next/cache";
import { cache } from "react";

import { type MapProject } from "@/features/map/markers";
import { viewerInterests } from "@/features/projects/recommendations/queries";
import { recommendProjects } from "@/features/projects/recommendations/rules";
import { emptyProject, type ProjectValues } from "@/features/projects/schema";
import {
  exploreOrder,
  type ExploreParams,
  exploreWhere,
  PAGE_SIZE,
} from "@/features/projects/search";
import { isProfileVerified, profileVerification } from "@/lib/badges";
import { db } from "@/lib/db";
import { demoPrefix } from "@/lib/demo";
import { paginate, slicePage } from "@/lib/pagination";

/** A person as a project page names them, with what it takes to know the badge beside the name. */
const personSelect = {
  name: true,
  image: true,
  profile: { select: { username: true, shownBadge: true } },
  badges: { select: { badgeKey: true } },
} as const;

/** Everything a project page shows, whoever looks at it. */
const pageInclude = {
  images: { orderBy: { position: "asc" } },
  owner: {
    select: {
      ...personSelect,
      hiddenAt: true,
      profile: { select: { ...personSelect.profile.select, linkedinUrl: true } },
    },
  },
  credits: {
    orderBy: { invitedAt: "asc" },
    include: { user: { select: personSelect } },
  },
} as const;

/** A project as its owner sees it, or null when it is not theirs. */
export async function getOwnProject(id: string, ownerId: string) {
  return db().project.findFirst({ where: { id, ownerId }, include: pageInclude });
}

export type OwnProject = NonNullable<Awaited<ReturnType<typeof getOwnProject>>>;

/**
 * The project behind a public address. Published projects are for everyone;
 * anything else only for its owner, who is told so on the page, and for the team.
 */
export async function getProjectBySlug(
  slug: string,
  viewerId: string | null,
  viewerIsStaff = false,
) {
  // The database client draws random values when it is first built: per request, never in the static shell.
  await io();
  const project = await db().project.findUnique({ where: { slug }, include: pageInclude });
  if (!project) {
    return null;
  }
  // The team reads anything that was sent to it, exactly as the public would. Never a draft.
  const forStaff = viewerIsStaff && project.status !== "draft";
  return project.status === "published" || project.ownerId === viewerId || forStaff
    ? project
    : null;
}

/**
 * Only what a search engine or a link preview may read: published projects.
 * Asked for by the page's title and by its structured data: once per request.
 */
export const getPublishedSummary = cache(async (slug: string) => {
  await io();
  return db().project.findFirst({
    where: { slug, status: "published" },
    select: {
      name: true,
      tagline: true,
      slug: true,
      description: true,
      logoUrl: true,
      mainCategory: true,
      mainUrl: true,
      upvotes: true,
      commentCount: true,
      publishedAt: true,
      updatedAt: true,
      images: { orderBy: { position: "asc" }, take: 1 },
      owner: { select: { name: true, hiddenAt: true, profile: { select: { username: true } } } },
    },
  });
});

/** The published projects an assistant is pointed to: the most supported first. */
export async function listForAssistants(take = 200) {
  await io();
  return db().project.findMany({
    where: { status: "published", slug: { not: null } },
    orderBy: [{ upvotes: "desc" }, { publishedAt: "desc" }, { id: "desc" }],
    take,
    select: { slug: true, name: true, tagline: true, mainCategory: true },
  });
}

const cardSelect = {
  id: true,
  slug: true,
  status: true,
  name: true,
  tagline: true,
  logoUrl: true,
  mainCategory: true,
  stage: true,
  reviewNote: true,
  updatedAt: true,
  ownerId: true,
  upvotes: true,
  commentCount: true,
} as const;

export type ProjectCardData = Awaited<
  ReturnType<typeof listPublishedProjectsOf>
>["items"][number] & {
  /** Only on the owner's own list: the changes proposed to a published project. */
  revision?: { status: string } | null;
};

/** Every project a person is responsible for, most recently touched first. */
export async function listOwnProjects(ownerId: string, page: number) {
  const table = db().project;
  const where = { ownerId };
  return paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: { ...cardSelect, revision: { select: { status: true } } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      }),
  );
}

/**
 * The published projects on someone's profile: the ones they are responsible
 * for and the ones where they accepted a creator credit.
 */
export async function listPublishedProjectsOf(userId: string, page: number) {
  const table = db().project;
  const where = {
    status: "published",
    OR: [{ ownerId: userId }, { credits: { some: { userId, status: "accepted" } } }],
  };
  return paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: cardSelect,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      }),
  );
}

/** One page of the published projects that match the filters, and how many match in all. */
export async function searchProjects(params: ExploreParams) {
  await io();
  const where = exploreWhere(params, new Date());
  const table = db().project;
  const orderBy = [...exploreOrder(params), { id: "asc" as const }];
  const interests = params.ordem === "para-si" ? await viewerInterests() : null;
  const recommendation = interests?.weights.size ? "personal" : "recent";

  if (interests?.weights.size) {
    const candidates = await table.findMany({
      where,
      orderBy,
      select: { id: true, mainCategory: true, secondaryCategories: true },
    });
    const { items, ...result } = slicePage(
      recommendProjects(candidates, interests),
      params.pagina ?? 1,
      PAGE_SIZE,
    );
    const ids = items.map(({ id }) => id);
    const cards = ids.length
      ? await table.findMany({ where: { ...where, id: { in: ids } }, select: cardSelect })
      : [];
    const byId = new Map(cards.map((card) => [card.id, card]));
    const projects = ids.flatMap((id) => {
      const card = byId.get(id);
      return card ? [card] : [];
    });
    return { ...result, projects, recommendation };
  }

  const { items, ...result } = await paginate(
    params.pagina ?? 1,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: cardSelect,
        orderBy,
      }),
    PAGE_SIZE,
  );
  return { ...result, projects: items, recommendation };
}

export const rowSelect = {
  ...cardSelect,
  secondaryCategories: true,
  baseCountry: true,
  baseProvince: true,
  publishedAt: true,
} as const;

export type ProjectRowData = Awaited<ReturnType<typeof homeProjects>>["top"][number];

/**
 * The projects the home page lists: the most supported of all time and the
 * newest. The week's ranking is made of announcements and comes from there.
 */
export async function homeProjects() {
  await io();
  const demoProject = { startsWith: `${demoPrefix}project-` };
  const [top, recent, demos] = await Promise.all([
    db().project.findMany({
      // Only projects people actually supported: a list of zeros ranks nothing.
      where: { status: "published", upvotes: { gt: 0 }, NOT: { id: demoProject } },
      select: rowSelect,
      orderBy: [{ upvotes: "desc" }, { publishedAt: "desc" }, { id: "desc" }],
      take: 5,
    }),
    db().project.findMany({
      where: { status: "published", NOT: { id: demoProject } },
      select: rowSelect,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      take: 4,
    }),
    db().project.findMany({
      where: { status: "published", id: demoProject },
      select: rowSelect,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      take: 3,
    }),
  ]);
  return { top, recent, demos };
}

/** The published projects someone supported, most recent support first. */
export async function listSupportedProjects(userId: string, page: number) {
  const table = db().projectVote;
  const where = { userId, value: 1, valid: true, project: { status: "published" } };
  const result = await paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        select: { project: { select: cardSelect } },
        orderBy: [{ createdAt: "desc" }, { projectId: "asc" }],
      }),
  );
  return { ...result, items: result.items.map((row) => row.project) };
}

/** The first people to join, in the order they joined. Only what their public profile shows. */
export async function firstMembers(take: number) {
  const rows = await db().onboarding.findMany({
    where: { user: { profile: { isNot: null }, hiddenAt: null } },
    select: {
      memberNumber: true,
      user: {
        select: {
          name: true,
          image: true,
          profile: { select: { username: true } },
          badges: {
            where: { badgeKey: profileVerification.key },
            select: { badgeKey: true },
          },
        },
      },
    },
    orderBy: { memberNumber: "asc" },
    take,
  });
  return rows.flatMap((row) =>
    row.user.profile
      ? [
          {
            memberNumber: row.memberNumber,
            name: row.user.name,
            image: row.user.image,
            username: row.user.profile.username,
            verified: isProfileVerified(row.user.badges),
          },
        ]
      : [],
  );
}

/** How many people have joined. */
export async function memberCount() {
  return db().onboarding.count();
}

/** The projects published most recently. */
export async function latestProjects(take: number) {
  await io();
  return db().project.findMany({
    where: { status: "published" },
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

/** Other published projects that share a category with this one, newest first. */
export async function relatedProjects(
  project: { id: string; mainCategory: string | null; secondaryCategories: string[] },
  take = 3,
) {
  const categories = [project.mainCategory, ...project.secondaryCategories].filter(
    (key): key is string => Boolean(key),
  );
  if (categories.length === 0) {
    return [];
  }
  return db().project.findMany({
    where: {
      status: "published",
      id: { not: project.id },
      OR: [{ mainCategory: { in: categories } }, { secondaryCategories: { hasSome: categories } }],
    },
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
    take,
  });
}

/**
 * How many published projects there are: in all, per category (main or
 * secondary), per province of Angola and per country outside it.
 */
export async function projectCounts() {
  await io();
  const rows = await db().project.findMany({
    where: { status: "published" },
    select: {
      mainCategory: true,
      secondaryCategories: true,
      baseCountry: true,
      baseProvince: true,
      requests: true,
    },
  });
  const count = (map: Map<string, number>, key: string | null) => {
    if (key) {
      map.set(key, (map.get(key) ?? 0) + 1);
    }
  };
  const categories = new Map<string, number>();
  const provinces = new Map<string, number>();
  const countries = new Map<string, number>();
  const requests = new Map<string, number>();
  for (const row of rows) {
    for (const key of new Set(row.requests)) {
      count(requests, key);
    }
    for (const key of new Set([row.mainCategory, ...row.secondaryCategories])) {
      count(categories, key);
    }
    if (row.baseCountry === "ao") {
      count(provinces, row.baseProvince);
    } else {
      count(countries, row.baseCountry);
    }
  }
  const inAngola = rows.filter((row) => row.baseCountry === "ao").length;
  return { total: rows.length, inAngola, categories, provinces, countries, requests };
}

/** Every published project with what the map needs: where its base is and how to list it. */
export async function listMapProjects(): Promise<MapProject[]> {
  await io();
  const rows = await db().project.findMany({
    where: { status: "published", slug: { not: null } },
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      logoUrl: true,
      mainCategory: true,
      secondaryCategories: true,
      baseCountry: true,
      baseProvince: true,
    },
    orderBy: { publishedAt: "desc" },
    take: 2000,
  });
  return rows.map(({ baseCountry, baseProvince, slug, ...rest }) => ({
    ...rest,
    slug: slug ?? "",
    country: baseCountry,
    province: baseProvince,
  }));
}

/** The addresses a search engine should know: published projects and their people. */
export async function publicAddresses() {
  const [projects, profiles] = await Promise.all([
    db().project.findMany({
      where: { status: "published", slug: { not: null } },
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
      take: 5000,
    }),
    db().profile.findMany({
      // A hidden profile answers "not found": it has no place in a list of what exists.
      where: { user: { hiddenAt: null } },
      select: { username: true, updatedAt: true },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
  ]);
  return { projects, profiles };
}

/** The creator credits waiting for this person's answer. */
export async function listPendingCredits(userId: string, page: number) {
  const table = db().projectCredit;
  const where = { userId, status: "pending" };
  return paginate(
    page,
    () => table.count({ where }),
    (window) =>
      table.findMany({
        ...window,
        where,
        orderBy: [{ invitedAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          role: true,
          project: {
            select: {
              name: true,
              owner: { select: { name: true, profile: { select: { username: true } } } },
            },
          },
        },
      }),
  );
}

/** A stored project as the form holds it: "" where nothing was answered. */
export function toValues(project: {
  [Key in keyof ProjectValues]: ProjectValues[Key] | null;
}): ProjectValues {
  const values: Record<string, ProjectValues[keyof ProjectValues]> = {};
  for (const key of Object.keys(emptyProject) as (keyof ProjectValues)[]) {
    values[key] = project[key] ?? emptyProject[key];
  }
  return values as ProjectValues;
}
