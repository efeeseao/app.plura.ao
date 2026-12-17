import { Suspense } from "react";

import { Link } from "@/components/link";
import { hideProject, restoreProject, setEditorialBadge } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminProjects } from "@/features/admin/queries";
import {
  Actions,
  AdminFallback,
  AdminHeading,
  Empty,
  Fold,
  Panel,
  SearchForm,
  Tag,
} from "@/features/admin/ui";
import { monthKeyOf } from "@/features/ranking/week";
import { requireStaff } from "@/lib/session";

const editorialBadges = [
  { key: "staff-pick", name: "Escolha da equipa" },
  { key: "project-of-month", name: "Projecto do mês" },
] as const;

const searchOf = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim().slice(0, 80) : "";

async function Projects({ searchParams }: Pick<PageProps<"/admin/projectos">, "searchParams">) {
  await requireStaff("admin");
  const search = searchOf((await searchParams).q);
  const projects = await adminProjects(search);
  const month = monthKeyOf(new Date());
  return (
    <>
      <SearchForm
        defaultValue={search}
        label="Procurar um projecto pelo nome"
        placeholder="Nome do projecto"
      />
      {projects.length === 0 ? (
        <Empty>Nenhum projecto encontrado.</Empty>
      ) : (
        <ul className="flex flex-col gap-4">
          {projects.map((project) => (
            <li key={project.id}>
              <Panel>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-semibold">
                      {project.slug ? (
                        <Link
                          href={`/projectos/${project.slug}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {project.name}
                        </Link>
                      ) : (
                        project.name
                      )}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      De {project.owner.name}. Saldo {project.score} ({project.upvotes} a favor,{" "}
                      {project.downvotes} contra).
                    </p>
                  </div>
                  {project.status === "hidden" ? (
                    <Tag tone="bad">Ocultado</Tag>
                  ) : (
                    <Tag tone="good">Publicado</Tag>
                  )}
                </div>
                {project.status === "hidden" && project.reviewNote && (
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">Motivo:</span> {project.reviewNote}
                  </p>
                )}
                <Actions>
                  <p>
                    <Link
                      href={`/admin/projectos/${project.id}/votos`}
                      className="text-sm font-medium underline underline-offset-4"
                    >
                      Ver os votos
                    </Link>
                  </p>
                  {project.status === "published" && (
                    <Fold summary="Distintivos da equipa">
                      <p className="mb-3 text-sm text-muted-foreground">
                        Escolhas editoriais, identificadas como tal na página do projecto. O
                        projecto do mês vale para o mês em curso e só um projecto o pode ter.
                      </p>
                      <div className="flex flex-col gap-2">
                        {editorialBadges.map((badge) => {
                          const held = project.badges.some((item) =>
                            badge.key === "project-of-month"
                              ? item.badgeKey === badge.key && item.period === month
                              : item.badgeKey === badge.key,
                          );
                          return (
                            <DecisionForm
                              key={badge.key}
                              action={setEditorialBadge}
                              fields={{
                                id: project.id,
                                badge: badge.key,
                                grant: held ? "false" : "true",
                              }}
                              label={held ? `Retirar "${badge.name}"` : `Atribuir "${badge.name}"`}
                            />
                          );
                        })}
                      </div>
                    </Fold>
                  )}
                  {project.status === "hidden" ? (
                    <DecisionForm
                      action={restoreProject}
                      fields={{ id: project.id }}
                      label="Repor o projecto"
                    />
                  ) : (
                    <Fold summary="Ocultar o projecto" danger>
                      <DecisionForm
                        action={hideProject}
                        fields={{ id: project.id }}
                        label="Ocultar"
                        reason="Porque é ocultado"
                        variant="destructive"
                      />
                    </Fold>
                  )}
                </Actions>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/projectos">) {
  return (
    <>
      <AdminHeading title="Projectos e votos">
        Os projectos publicados e os ocultados. Ocultar tira o projecto da vista do público sem
        apagar votos nem comentários, e pode ser desfeito.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Projects searchParams={searchParams} />
      </Suspense>
    </>
  );
}
