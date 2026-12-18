import { notFound } from "next/navigation";

import { ListPagination } from "@/components/list-pagination";
import { setVoteValidity } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { projectVotes } from "@/features/admin/queries";
import { Empty, Fold, formatDateTime, Panel, Tag } from "@/features/admin/ui";
import { pageNumber, type SearchParams, slicePage } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

export async function ProjectVotes({
  params,
  intercepted = false,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  intercepted?: boolean;
  searchParams?: Promise<SearchParams>;
}) {
  await requireStaff("admin");
  const { id: routeId } = await params;
  // Turbopack can retain repeated interception markers in the dynamic segment.
  const id = intercepted ? routeId.replace(/^(?:\(\.\))+/, "") : routeId;
  const project = id.length > 0 && id.length <= 64 ? await projectVotes(id) : null;
  if (!project) {
    notFound();
  }
  const search = (await searchParams) ?? {};
  const votes = slicePage(project.votes, pageNumber(search));
  const quick = project.votes.filter((vote) => vote.age.quick).length;
  const young = project.votes.filter((vote) => vote.age.young && !vote.age.quick).length;
  const sharing = project.votes.filter((vote) => vote.origin).length;
  return (
    <>
      <Panel className="mb-5">
        <h2 className="font-heading text-lg font-semibold">{project.name}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Saldo {project.score}: {project.upvotes} a favor, {project.downvotes} contra. Os votos
          invalidados não entram nesta conta.
        </p>
        {quick > 0 && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Sinal a ver:</span>{" "}
            {quick === 1
              ? "1 voto veio de uma conta criada minutos antes."
              : `${quick} votos vieram de contas criadas minutos antes.`}
          </p>
        )}
        {sharing > 0 && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Sinal a ver:</span> {sharing} votantes partilham a
            origem com outros. Pode ser uma casa, uma escola ou um escritório: é um sinal, não uma
            prova.
          </p>
        )}
        {young > 0 && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">Sinal a ver:</span>{" "}
            {young === 1
              ? "1 voto veio de uma conta criada no próprio dia."
              : `${young} votos vieram de contas criadas no próprio dia.`}
          </p>
        )}
      </Panel>
      {project.votes.length === 0 ? (
        <Empty>Este projecto ainda não tem votos.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {votes.items.map((vote) => (
            <li key={vote.userId}>
              <Panel>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{vote.user.name}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Tag tone={vote.value > 0 ? "good" : "plain"}>
                      {vote.value > 0 ? "A favor" : "Contra"}
                    </Tag>
                    {vote.age.quick ? (
                      <Tag tone="bad">Votou minutos depois de criar a conta</Tag>
                    ) : (
                      vote.age.young && <Tag tone="bad">Conta nova</Tag>
                    )}
                    {vote.origin && (
                      <Tag tone="bad">
                        Origem {vote.origin.group}, partilhada por {vote.origin.size}
                      </Tag>
                    )}
                    {!vote.valid && <Tag tone="bad">Invalidado</Tag>}
                  </div>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Votou em {formatDateTime(vote.createdAt)}. A conta tinha {vote.age.label}.
                </p>
                <div className="mt-3">
                  {vote.valid ? (
                    <Fold summary="Invalidar este voto" danger>
                      <DecisionForm
                        action={setVoteValidity}
                        fields={{ projectId: project.id, userId: vote.userId, valid: "false" }}
                        label="Invalidar"
                        reason="Porque é suspeito"
                        variant="destructive"
                      />
                    </Fold>
                  ) : (
                    <DecisionForm
                      action={setVoteValidity}
                      fields={{ projectId: project.id, userId: vote.userId, valid: "true" }}
                      label="Repor este voto"
                    />
                  )}
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
      <ListPagination
        path={`/admin/projectos/${project.id}/votos`}
        params={search}
        pagination={votes}
        replace={intercepted}
      />
    </>
  );
}
