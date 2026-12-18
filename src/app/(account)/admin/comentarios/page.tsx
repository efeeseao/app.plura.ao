import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { moderateComment } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { moderationLists } from "@/features/admin/queries";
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
import { commentHref, reportReasons } from "@/features/comments/rules";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

type Lists = Awaited<ReturnType<typeof moderationLists>>;

const reasonLabel = (value: string) =>
  reportReasons.find((reason) => reason.value === value)?.label ?? value;

function CommentText({ comment }: { comment: Lists["hidden"]["items"][number] }) {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">
          {comment.author?.name ?? "Conta apagada"}
        </span>{" "}
        em{" "}
        {comment.project.slug ? (
          <Link
            href={commentHref(comment.project.slug, comment.id)}
            className="underline underline-offset-4"
          >
            {comment.project.name}
          </Link>
        ) : (
          comment.project.name
        )}
        , {formatDateTime(comment.createdAt)}
      </p>
      <blockquote className="mt-2 border-l-2 pl-3 whitespace-pre-wrap">{comment.body}</blockquote>
    </>
  );
}

async function Lists({ searchParams }: Pick<PageProps<"/admin/comentarios">, "searchParams">) {
  await requireStaff();
  const params = await searchParams;
  const { reported, hidden } = await moderationLists(
    pageNumber(params),
    pageNumber(params, "pagina-ocultados"),
  );
  return (
    <>
      <section aria-labelledby="denunciados">
        <h2 id="denunciados" className="mb-3 font-heading text-lg font-semibold">
          Denunciados ({reported.total})
        </h2>
        {reported.total === 0 ? (
          <Empty>Nenhuma denúncia por resolver.</Empty>
        ) : (
          <ul className="flex flex-col gap-4">
            {reported.items.map((comment) => (
              <li key={comment.id}>
                <Panel>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    <Tag tone="bad">
                      {comment.reports.length === 1
                        ? "1 denúncia"
                        : `${comment.reports.length} denúncias`}
                    </Tag>
                    {comment.status === "hidden" && <Tag>Já ocultado</Tag>}
                  </div>
                  <CommentText comment={comment} />
                  <ul className="mt-3 flex flex-col gap-1 text-sm text-muted-foreground">
                    {comment.reports.map((report, index) => (
                      <li key={index}>
                        {reasonLabel(report.reason)}, por {report.reporter.name},{" "}
                        {formatDateTime(report.createdAt)}
                      </li>
                    ))}
                  </ul>
                  <Actions>
                    <DecisionForm
                      action={moderateComment}
                      fields={{ id: comment.id, decision: "dismiss" }}
                      label="Arquivar as denúncias, sem mexer no comentário"
                    />
                    {comment.status === "visible" && (
                      <Fold summary="Ocultar o comentário">
                        <DecisionForm
                          action={moderateComment}
                          fields={{ id: comment.id, decision: "hide" }}
                          label="Ocultar"
                          reason="Porque é ocultado"
                        />
                      </Fold>
                    )}
                    <Fold summary="Apagar o comentário" danger>
                      <DecisionForm
                        action={moderateComment}
                        fields={{ id: comment.id, decision: "delete" }}
                        label="Apagar para sempre"
                        reason="Porque é apagado"
                        variant="destructive"
                      />
                    </Fold>
                  </Actions>
                </Panel>
              </li>
            ))}
          </ul>
        )}
        <ListPagination
          path="/admin/comentarios"
          params={params}
          pagination={reported}
          label="Páginas de comentários denunciados"
          anchor="denunciados"
        />
      </section>

      <section aria-labelledby="ocultados" className="mt-10">
        <h2 id="ocultados" className="mb-3 font-heading text-lg font-semibold">
          Ocultados ({hidden.total})
        </h2>
        {hidden.total === 0 ? (
          <Empty>Nenhum comentário ocultado.</Empty>
        ) : (
          <ul className="flex flex-col gap-4">
            {hidden.items.map((comment) => (
              <li key={comment.id}>
                <Panel>
                  <CommentText comment={comment} />
                  <Actions>
                    <DecisionForm
                      action={moderateComment}
                      fields={{ id: comment.id, decision: "show" }}
                      label="Repor na conversa"
                    />
                    <Fold summary="Apagar o comentário" danger>
                      <DecisionForm
                        action={moderateComment}
                        fields={{ id: comment.id, decision: "delete" }}
                        label="Apagar para sempre"
                        reason="Porque é apagado"
                        variant="destructive"
                      />
                    </Fold>
                  </Actions>
                </Panel>
              </li>
            ))}
          </ul>
        )}
        <ListPagination
          path="/admin/comentarios"
          params={params}
          pagination={hidden}
          pageKey="pagina-ocultados"
          label="Páginas de comentários ocultados"
          anchor="ocultados"
        />
      </section>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/comentarios">) {
  return (
    <>
      <AdminHeading title="Comentários">
        As denúncias agrupadas por comentário: uma decisão fecha todas de uma vez. Ocultar é
        reversível e é a acção por omissão; apagar é para o que não deve ficar legível.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Lists searchParams={searchParams} />
      </Suspense>
    </>
  );
}
