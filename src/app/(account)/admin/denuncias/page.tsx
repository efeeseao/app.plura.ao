import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { dismissReports, hideProject, setUserHidden } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { openReports } from "@/features/admin/queries";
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
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

async function Reports({ searchParams }: Pick<PageProps<"/admin/denuncias">, "searchParams">) {
  const user = await requireStaff();
  const params = await searchParams;
  const result = await openReports(pageNumber(params));
  const targets = result.items;
  if (targets.length === 0) {
    return <Empty>Nenhum projecto ou perfil com denúncias por ver.</Empty>;
  }
  const isAdmin = user.role === "admin";
  return (
    <>
      <ol className="flex flex-col gap-4">
        {targets.map((target) => {
          const project = target.targetType === "project";
          return (
            <li key={`${target.targetType}:${target.targetId}`}>
              <Panel>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-semibold break-words">
                      {target.label}
                    </h2>
                    {target.detail && <p className="text-muted-foreground">{target.detail}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Tag>{project ? "Projecto" : "Perfil"}</Tag>
                    <Tag tone="bad">
                      {target.count === 1 ? "1 denúncia" : `${target.count} denúncias`}
                    </Tag>
                    {!target.visible && <Tag>Já não está público</Tag>}
                  </div>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {target.reasons
                    .map((reason) =>
                      reason.count === 1 ? reason.label : `${reason.label} (${reason.count})`,
                    )
                    .join(" · ")}
                </p>
                <ul className="mt-3 flex flex-col gap-2 border-l-2 pl-3 text-sm">
                  {target.reports.map((report) => (
                    <li key={report.id}>
                      <p>
                        <span className="font-medium">{report.reporter}</span>
                        <span className="text-muted-foreground">
                          {" "}
                          · {report.reason} · {formatDateTime(report.createdAt)}
                        </span>
                      </p>
                      {report.note && <p className="mt-0.5 break-words">{report.note}</p>}
                    </li>
                  ))}
                </ul>
                {target.href && (
                  <p className="mt-3">
                    <Link
                      href={target.href}
                      className="text-sm font-medium underline underline-offset-4"
                    >
                      {project ? "Ver o projecto" : "Ver o perfil"}
                    </Link>
                  </p>
                )}
                <Actions>
                  <DecisionForm
                    action={dismissReports}
                    fields={{ targetType: target.targetType, targetId: target.targetId }}
                    label="Arquivar as denúncias"
                  />
                  {isAdmin && target.visible && (
                    <Fold summary={project ? "Ocultar o projecto" : "Ocultar o perfil"} danger>
                      {project ? (
                        <DecisionForm
                          action={hideProject}
                          fields={{ id: target.targetId }}
                          label="Ocultar"
                          reason="Porque é ocultado"
                          variant="destructive"
                        />
                      ) : (
                        <DecisionForm
                          action={setUserHidden}
                          fields={{ id: target.targetId, hidden: "true" }}
                          label="Ocultar"
                          reason="Porque é ocultado"
                          variant="destructive"
                        />
                      )}
                    </Fold>
                  )}
                </Actions>
                {!isAdmin && target.visible && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Ocultar um projecto ou um perfil cabe a um administrador.
                  </p>
                )}
              </Panel>
            </li>
          );
        })}
      </ol>
      <ListPagination path="/admin/denuncias" params={params} pagination={result} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/denuncias">) {
  return (
    <>
      <AdminHeading title="Denúncias">
        Os projectos e os perfis que alguém denunciou, do mais denunciado para o menos. Arquivar
        fecha as denúncias sem mexer no que foi denunciado; ocultar também as fecha.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </>
  );
}
