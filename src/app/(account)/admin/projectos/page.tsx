import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { Button } from "@/components/ui/button";
import { AdminActionMenu } from "@/features/admin/action-menu";
import { hideProject, restoreProject, setEditorialBadge } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminProjects } from "@/features/admin/queries";
import {
  Actions,
  AdminCardGrid,
  AdminCardGridFallback,
  AdminHeading,
  Empty,
  Panel,
  SearchForm,
  Tag,
} from "@/features/admin/ui";
import { monthKeyOf } from "@/features/ranking/week";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

const editorialBadges = [
  { key: "staff-pick", name: "Escolha da equipa" },
  { key: "project-of-month", name: "Projecto do mês" },
] as const;

const searchOf = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim().slice(0, 80) : "";

async function Projects({ searchParams }: Pick<PageProps<"/admin/projectos">, "searchParams">) {
  await requireStaff("admin");
  const params = await searchParams;
  const search = searchOf(params.q);
  const result = await adminProjects(search, pageNumber(params));
  const projects = result.items;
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
        <AdminCardGrid>
          {projects.map((project) => (
            <li key={project.id}>
              <Panel className="h-full p-4 wrap-anywhere">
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
                  <Button asChild variant="outline">
                    <Link
                      href={`/admin/projectos/${project.id}/votos`}
                      prefetch={false}
                      scroll={false}
                    >
                      Ver os votos
                    </Link>
                  </Button>
                  <AdminActionMenu
                    name={project.name}
                    actions={[
                      ...(project.status === "published"
                        ? [
                            {
                              label: "Distintivos da equipa",
                              description: `Escolhas editoriais para ${project.name}. O distintivo de projecto do mês só pode ser atribuído a um projecto por mês.`,
                              content: (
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
                                        label={
                                          held
                                            ? `Retirar "${badge.name}"`
                                            : `Atribuir "${badge.name}"`
                                        }
                                      />
                                    );
                                  })}
                                </div>
                              ),
                            },
                          ]
                        : []),
                      project.status === "hidden"
                        ? {
                            label: "Repor o projecto",
                            description: `${project.name} volta a ficar visível ao público.`,
                            content: (
                              <DecisionForm
                                action={restoreProject}
                                fields={{ id: project.id }}
                                label="Repor o projecto"
                              />
                            ),
                          }
                        : {
                            label: "Ocultar o projecto",
                            description: `${project.name} deixa de estar visível ao público. Os votos e os comentários são preservados.`,
                            destructive: true,
                            content: (
                              <DecisionForm
                                action={hideProject}
                                fields={{ id: project.id }}
                                label="Ocultar o projecto"
                                reason="Motivo para ocultar o projecto"
                                variant="destructive"
                              />
                            ),
                          },
                    ]}
                  />
                </Actions>
              </Panel>
            </li>
          ))}
        </AdminCardGrid>
      )}
      <ListPagination path="/admin/projectos" params={params} pagination={result} />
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
      <Suspense fallback={<AdminCardGridFallback />}>
        <Projects searchParams={searchParams} />
      </Suspense>
    </>
  );
}
