import Link from "next/link";
import { Suspense } from "react";

import { reviewProject } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { reviewQueue } from "@/features/admin/queries";
import {
  AdminFallback,
  AdminHeading,
  Empty,
  Fold,
  formatDateTime,
  Panel,
  Tag,
} from "@/features/admin/ui";
import { categoryName } from "@/lib/categories";
import { requireStaff } from "@/lib/session";

async function Queue() {
  await requireStaff();
  const projects = await reviewQueue();
  if (projects.length === 0) {
    return <Empty>Nada à espera de revisão.</Empty>;
  }
  return (
    <ol className="flex flex-col gap-4">
      {projects.map((project) => (
        <li key={project.id}>
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-heading text-lg font-semibold">{project.name}</h2>
                <p className="text-muted-foreground">{project.tagline}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.mainCategory && (
                  <Tag>{categoryName(project.mainCategory) ?? project.mainCategory}</Tag>
                )}
                {project.publishedAt && <Tag>Já esteve publicado</Tag>}
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Enviado por{" "}
              {project.owner.profile ? (
                <Link
                  href={`/@${project.owner.profile.username}`}
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  {project.owner.name}
                </Link>
              ) : (
                <span className="font-medium text-foreground">{project.owner.name}</span>
              )}
              {project.submittedAt && <> em {formatDateTime(project.submittedAt)}</>}
            </p>
            {project.slug && (
              <p className="mt-3">
                <Link
                  href={`/projectos/${project.slug}`}
                  className="text-sm font-medium underline underline-offset-4"
                >
                  Ver a página como o público a verá
                </Link>
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2 border-t pt-4">
              <DecisionForm
                action={reviewProject}
                fields={{ id: project.id, decision: "approve" }}
                label="Aprovar e publicar"
                variant="default"
              />
              <Fold summary="Pedir alterações">
                <DecisionForm
                  action={reviewProject}
                  fields={{ id: project.id, decision: "changes" }}
                  label="Pedir alterações"
                  reason="O que deve ser corrigido"
                />
              </Fold>
              <Fold summary="Rejeitar">
                <DecisionForm
                  action={reviewProject}
                  fields={{ id: project.id, decision: "reject" }}
                  label="Rejeitar"
                  reason="Porque não é aceite"
                  variant="destructive"
                />
              </Fold>
            </div>
          </Panel>
        </li>
      ))}
    </ol>
  );
}

export default function Page() {
  return (
    <>
      <AdminHeading title="Fila de revisão">
        Os projectos enviados, do mais antigo para o mais recente. Um projecto reenviado volta ao
        fim da fila.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Queue />
      </Suspense>
    </>
  );
}
