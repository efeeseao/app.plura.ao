import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { ProjectPlaque } from "@/components/project-plaque/project-plaque";
import type { Locale } from "@/features/i18n/locale";
import { publicLocale, translations } from "@/features/i18n/server";
import type { Translate } from "@/features/i18n/translate";
import type { badgesOf } from "@/features/ranking/queries";
import { placeLabel } from "@/features/ranking/rules";
import type { SearchParams } from "@/lib/pagination";
import { type ProjectBadgeAward, projectBadgeCatalog } from "@/lib/project-badges";

/** What a badge says under its plaque: the rule, with the place or number when it has one. */
function detailOf(t: Translate, award: ProjectBadgeAward, locale: Locale): string {
  if (award.key === "pioneer" && award.rank) {
    return t`Projecto n.º ${award.rank} publicado na Plura.`;
  }
  if (award.rank && award.period?.includes("-W")) {
    return t`${placeLabel(award.rank, locale)} lugar no fecho do ranking semanal.`;
  }
  return t(projectBadgeCatalog[award.key].description);
}

/** The badges a project has earned, on its page. They belong to the project, never to a person. */
export async function Achievements({
  awards,
  path,
  params,
}: {
  awards: Awaited<ReturnType<typeof badgesOf>>;
  path: string;
  params: SearchParams;
}) {
  const locale = await publicLocale();
  const t = translations(locale);

  if (awards.total === 0) {
    return null;
  }
  return (
    <section
      id="conquistas"
      aria-labelledby="conquistas-titulo"
      className="scroll-mt-24 rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7"
    >
      <h2 id="conquistas-titulo" className="font-heading text-xl font-bold tracking-tight">
        {t("Conquistas")}
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {awards.items.map((award) => {
          const week = award.period?.includes("-W") ? award.period : null;
          return (
            <li
              key={`${award.key}-${award.period ?? ""}`}
              className="flex flex-col items-center text-center"
            >
              <ProjectPlaque
                kind={award.key}
                period={award.period}
                rank={award.rank ?? undefined}
                number={award.key === "pioneer" ? (award.rank ?? undefined) : undefined}
                className="size-28"
              />
              <h3 className="mt-2 font-semibold">{t(projectBadgeCatalog[award.key].name)}</h3>
              <p className="text-sm text-pretty text-muted-foreground">
                {detailOf(t, award, locale)}
              </p>
              {week && (
                <Link
                  href={`/ranking/${week}`}
                  className="mt-1 rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {t("Ver essa semana")}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <ListPagination
        path={path}
        params={params}
        pagination={awards}
        pageKey="pagina-conquistas"
        anchor="conquistas"
        label={t("Paginação de conquistas")}
      />
    </section>
  );
}
