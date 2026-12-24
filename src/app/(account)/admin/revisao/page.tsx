import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { reviewProject, reviewRevision } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { reviewQueue, revisionQueue } from "@/features/admin/queries";
import {
  Actions,
  AdminFallback,
  AdminHeading,
  Empty,
  Fold,
  formatDateTime,
  Panel,
  Tag,
} from "@/features/admin/ui";
import { statusLabel } from "@/features/projects/options";
import { materialFields } from "@/features/projects/schema";
import type { SimilarProject } from "@/features/projects/similar";
import { fieldLabels } from "@/features/revisions/rules";
import { categoryName } from "@/lib/categories";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

/** A stored value as a person reads it: category names, and a word for "nothing". */
function shown(field: string, value: string | string[] | null | undefined) {
  const named = (key: string) =>
    field === "mainCategory" || field === "secondaryCategories" ? (categoryName(key) ?? key) : key;
  const text = Array.isArray(value) ? value.map(named).join(", ") : value ? named(value) : "";
  return text === "" ? <span className="text-muted-foreground italic">vazio</span> : text;
}

/** Other projects that share a link with the one being reviewed. For the reviewer to judge. */
function SameLinks({ similar }: { similar: SimilarProject[] }) {
  if (similar.length === 0) {
    return null;
  }
  return (
    <div
      data-similar={similar.length}
      className="mt-3 rounded-lg border border-amber-500/60 bg-amber-400/15 px-3 py-2.5 text-sm"
    >
      <p className="font-semibold">
        {similar.length === 1
          ? "Outro projecto tem um link igual."
          : "Outros projectos têm links iguais."}
      </p>
      <p className="text-muted-foreground">
        Pode ser o mesmo projecto enviado duas vezes. Links iguais não impedem a aprovação.
      </p>
      <ul className="mt-1.5 flex flex-col gap-1">
        {similar.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {project.status === "published" && project.slug ? (
              <Link
                href={`/projectos/${project.slug}`}
                className="font-medium underline underline-offset-4"
              >
                {project.name}
              </Link>
            ) : (
              <span className="font-medium">{project.name}</span>
            )}
            <Tag>{statusLabel(project.status)}</Tag>
            {project.own && <Tag tone="warn">Da mesma pessoa</Tag>}
          </li>
        ))}
      </ul>
    </div>
  );
}

async function Proposals({
  params,
}: {
  params: Awaited<PageProps<"/admin/revisao">["searchParams"]>;
}) {
  const result = await revisionQueue(pageNumber(params, "pagina-propostas"));
  const revisions = result.items;
  if (revisions.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="propostas" className="mt-10">
      <h2 id="propostas" className="font-heading text-xl font-bold tracking-tight">
        Alterações a projectos publicados
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        A página pública fica como está até aprovar. Só são mostrados os campos que mudam.
      </p>
      <ol className="mt-4 flex flex-col gap-4">
        {revisions.map((revision) => (
          <li key={revision.id}>
            <Panel>
              <h3 className="font-heading text-lg font-semibold break-words">
                {revision.project.name}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Proposto por{" "}
                <span className="font-medium text-foreground">{revision.project.owner.name}</span>
                {revision.sentAt && <> em {formatDateTime(revision.sentAt)}</>}
                {revision.project.slug && (
                  <>
                    {" · "}
                    <Link
                      href={`/projectos/${revision.project.slug}`}
                      className="font-medium text-foreground underline underline-offset-4"
                    >
                      Ver a página actual
                    </Link>
                  </>
                )}
              </p>
              <dl className="mt-4 flex flex-col gap-4">
                {materialFields
                  .filter((field) => field in revision.changes)
                  .map((field) => (
                    <div key={field}>
                      <dt className="text-sm font-semibold">{fieldLabels[field]}</dt>
                      <dd className="mt-1.5 grid gap-2 text-sm sm:grid-cols-2">
                        <div className="rounded-lg border bg-background p-3">
                          <p className="mb-1 text-xs font-medium text-muted-foreground">Agora</p>
                          <p className="break-words whitespace-pre-wrap">
                            {shown(field, revision.current[field])}
                          </p>
                        </div>
                        <div className="rounded-lg border border-lime bg-lime/15 p-3">
                          <p className="mb-1 text-xs font-medium text-muted-foreground">Proposto</p>
                          <p className="break-words whitespace-pre-wrap">
                            {shown(field, revision.changes[field])}
                          </p>
                        </div>
                      </dd>
                    </div>
                  ))}
              </dl>
              <SameLinks similar={revision.similar} />
              <Actions>
                <DecisionForm
                  action={reviewRevision}
                  fields={{
                    id: revision.id,
                    version: revision.updatedAt.toISOString(),
                    decision: "approve",
                  }}
                  label="Aprovar e publicar as alterações"
                  variant="default"
                />
                <Fold summary="Devolver" danger>
                  <DecisionForm
                    action={reviewRevision}
                    fields={{
                      id: revision.id,
                      version: revision.updatedAt.toISOString(),
                      decision: "reject",
                    }}
                    label="Devolver a proposta"
                    reason="Porque não é aceite"
                    variant="destructive"
                  />
                </Fold>
              </Actions>
            </Panel>
          </li>
        ))}
      </ol>
      <ListPagination
        path="/admin/revisao"
        params={params}
        pagination={result}
        pageKey="pagina-propostas"
        label="Páginas de alterações propostas"
        anchor="propostas"
      />
    </section>
  );
}

async function Queue({ searchParams }: Pick<PageProps<"/admin/revisao">, "searchParams">) {
  await requireStaff();
  const params = await searchParams;
  const result = await reviewQueue(pageNumber(params));
  const projects = result.items;
  if (projects.length === 0) {
    return (
      <>
        <Empty>Nenhum projecto novo à espera de revisão.</Empty>
        <Proposals params={params} />
      </>
    );
  }
  return (
    <>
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
              <SameLinks similar={project.similar} />
              <Actions>
                <DecisionForm
                  action={reviewProject}
                  fields={{
                    id: project.id,
                    version: project.updatedAt.toISOString(),
                    decision: "approve",
                  }}
                  label="Aprovar e publicar"
                  variant="default"
                />
                <Fold summary="Pedir alterações">
                  <DecisionForm
                    action={reviewProject}
                    fields={{
                      id: project.id,
                      version: project.updatedAt.toISOString(),
                      decision: "changes",
                    }}
                    label="Pedir alterações"
                    reason="O que deve ser corrigido"
                  />
                </Fold>
                <Fold summary="Rejeitar" danger>
                  <DecisionForm
                    action={reviewProject}
                    fields={{
                      id: project.id,
                      version: project.updatedAt.toISOString(),
                      decision: "reject",
                    }}
                    label="Rejeitar"
                    reason="Porque não é aceite"
                    variant="destructive"
                  />
                </Fold>
              </Actions>
            </Panel>
          </li>
        ))}
      </ol>
      <ListPagination path="/admin/revisao" params={params} pagination={result} />
      <Proposals params={params} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/revisao">) {
  return (
    <>
      <AdminHeading title="Fila de revisão">
        Os projectos enviados, do mais antigo para o mais recente, e depois as alterações propostas
        a projectos já publicados. Um projecto reenviado volta ao fim da fila.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </>
  );
}
