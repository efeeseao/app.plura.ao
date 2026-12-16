import Link from "next/link";
import { Suspense } from "react";

import { hideProject, restoreProject } from "@/features/admin/actions";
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
import { requireStaff } from "@/lib/session";

const searchOf = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim().slice(0, 80) : "";

async function Projects({ searchParams }: Pick<PageProps<"/admin/projectos">, "searchParams">) {
  await requireStaff("admin");
  const search = searchOf((await searchParams).q);
  const projects = await adminProjects(search);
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
