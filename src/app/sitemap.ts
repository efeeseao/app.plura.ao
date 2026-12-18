import { type MetadataRoute } from "next";
import { connection } from "next/server";

import { localizedHref } from "@/features/i18n/locale";
import { publicAddresses } from "@/features/projects/queries";
import { closedWeekKeys } from "@/features/ranking/queries";
import { categoryGroups } from "@/lib/categories";
import { env } from "@/lib/env";

/** Every public page: the fixed ones, each category, each published project and each profile. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read from the database on each request, never at build time.
  await connection();
  const base = env().BETTER_AUTH_URL.replace(/\/$/, "");
  const [{ projects, profiles }, weeks] = await Promise.all([publicAddresses(), closedWeekKeys()]);

  const entries = [
    ...[
      "",
      "/projectos",
      "/projectos/categorias",
      "/mapa",
      "/ranking",
      "/anuncios",
      "/patrocinadores",
      "/sobre",
      "/brand",
      "/termos",
      "/privacidade",
    ].map((path) => ({
      url: `${base}${path}`,
    })),
    ...categoryGroups.flatMap((group) =>
      group.categories.map((category) => ({
        url: `${base}/projectos/categorias/${category.key}`,
      })),
    ),
    ...weeks.map((week) => ({
      url: `${base}/ranking/${week.key}`,
      lastModified: week.closedAt,
    })),
    ...projects.map((project) => ({
      url: `${base}/projectos/${project.slug ?? ""}`,
      lastModified: project.updatedAt,
    })),
    ...profiles.map((profile) => ({
      url: `${base}/@${profile.username}`,
      lastModified: profile.updatedAt,
    })),
  ];
  return entries.flatMap((entry) => {
    const path = new URL(entry.url).pathname;
    const en = `${base}${localizedHref(path, "en")}`;
    const alternates = { languages: { "pt-AO": entry.url, en, "x-default": entry.url } };
    return [
      { ...entry, alternates },
      { ...entry, url: en, alternates },
    ];
  });
}
