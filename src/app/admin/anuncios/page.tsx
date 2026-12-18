import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { reviewAnnouncement, setAnnouncementHidden } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminAnnouncements } from "@/features/admin/queries";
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
import { kindLabel, supportsLabel } from "@/features/announcements/rules";
import { availabilityOptions, labelOf } from "@/features/projects/options";
import { weekFromKey, weekTitle } from "@/features/ranking/week";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

type Row = Awaited<ReturnType<typeof adminAnnouncements>>["waiting"]["items"][number];

function Announcement({ row }: { row: Row }) {
  const week = row.weekKey ? weekFromKey(row.weekKey) : null;
  const waiting = row.status === "in-review";
  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-lg font-semibold break-words">{row.title}</h3>
          <p className="text-sm text-muted-foreground">
            {row.project.slug && row.project.status === "published" ? (
              <Link
                href={`/projectos/${row.project.slug}`}
                className="font-medium text-foreground underline underline-offset-4"
              >
                {row.project.name}
              </Link>
            ) : (
              <span className="font-medium text-foreground">{row.project.name}</span>
            )}
            , por {row.project.owner.name} ·{" "}
            {waiting
              ? `enviado em ${formatDateTime(row.submittedAt)}`
              : row.publishedAt && `público desde ${formatDateTime(row.publishedAt)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Tag>{kindLabel(row.kind)}</Tag>
          {row.status === "hidden" && <Tag tone="bad">Ocultado</Tag>}
          {row.project.status !== "published" && <Tag tone="bad">Projecto fora do ar</Tag>}
        </div>
      </div>
      <p className="mt-3 text-sm break-words whitespace-pre-line">{row.body}</p>
      <p className="mt-3 text-sm text-muted-foreground">
        {waiting ? (
          <>
            O projecto diz estar:{" "}
            {labelOf(availabilityOptions, row.project.availability) ?? "sem indicação"}.
          </>
        ) : (
          <>
            {supportsLabel(row.supportCount)}
            {week && <> · {weekTitle(week)}</>}
          </>
        )}
      </p>
      {row.status === "hidden" && row.reviewNote && (
        <p className="mt-2 text-sm">
          <span className="font-semibold">Motivo:</span> {row.reviewNote}
        </p>
      )}
      <Actions>
        {waiting && (
          <>
            <DecisionForm
              action={reviewAnnouncement}
              fields={{ id: row.id, decision: "approve" }}
              label="Aprovar e publicar"
              variant="default"
            />
            <Fold summary="Não aceitar" danger>
              <DecisionForm
                action={reviewAnnouncement}
                fields={{ id: row.id, decision: "reject" }}
                label="Não aceitar"
                reason="Porque não é aceite"
                variant="destructive"
              />
            </Fold>
          </>
        )}
        {row.status === "published" && (
          <Fold summary="Ocultar o anúncio" danger>
            <DecisionForm
              action={setAnnouncementHidden}
              fields={{ id: row.id, hidden: "true" }}
              label="Ocultar"
              reason="Porque é ocultado"
              variant="destructive"
            />
          </Fold>
        )}
        {row.status === "hidden" && (
          <DecisionForm
            action={setAnnouncementHidden}
            fields={{ id: row.id, hidden: "false" }}
            label="Repor o anúncio"
          />
        )}
      </Actions>
    </Panel>
  );
}

async function Lists({ searchParams }: Pick<PageProps<"/admin/anuncios">, "searchParams">) {
  await requireStaff();
  const params = await searchParams;
  const { waiting, decided } = await adminAnnouncements(
    pageNumber(params),
    pageNumber(params, "pagina-publicos"),
  );
  return (
    <>
      <section aria-labelledby="espera">
        <h2 id="espera" className="font-heading text-xl font-bold tracking-tight">
          À espera de revisão
        </h2>
        {waiting.total === 0 ? (
          <div className="mt-3">
            <Empty>Nenhum anúncio à espera.</Empty>
          </div>
        ) : (
          <ol className="mt-3 flex flex-col gap-4">
            {waiting.items.map((row) => (
              <li key={row.id}>
                <Announcement row={row} />
              </li>
            ))}
          </ol>
        )}
        <ListPagination
          path="/admin/anuncios"
          params={params}
          pagination={waiting}
          label="Páginas de anúncios à espera"
          anchor="espera"
        />
      </section>
      {decided.total > 0 && (
        <section aria-labelledby="publicos" className="mt-10">
          <h2 id="publicos" className="font-heading text-xl font-bold tracking-tight">
            Públicos e ocultados
          </h2>
          <ul className="mt-3 flex flex-col gap-4">
            {decided.items.map((row) => (
              <li key={row.id}>
                <Announcement row={row} />
              </li>
            ))}
          </ul>
          <ListPagination
            path="/admin/anuncios"
            params={params}
            pagination={decided}
            pageKey="pagina-publicos"
            label="Páginas de anúncios públicos e ocultados"
            anchor="publicos"
          />
        </section>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/anuncios">) {
  return (
    <>
      <AdminHeading title="Anúncios">
        Um anúncio conta para o ranking da semana em que é aprovado, não daquela em que foi enviado.
        Ocultar tira-o do ranking e da página do projecto, e guarda os apoios.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Lists searchParams={searchParams} />
      </Suspense>
    </>
  );
}
