import { Suspense } from "react";

import { ListPagination } from "@/components/list-pagination";
import { auditTrail } from "@/features/admin/queries";
import { actionLabel } from "@/features/admin/rules";
import { AdminFallback, AdminHeading, Empty, formatDateTime } from "@/features/admin/ui";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

async function Trail({ searchParams }: Pick<PageProps<"/admin/registo">, "searchParams">) {
  await requireStaff();
  const params = await searchParams;
  const result = await auditTrail(pageNumber(params));
  const entries = result.items;
  if (entries.length === 0) {
    return <Empty>Ainda não há acções registadas.</Empty>;
  }
  return (
    <>
      <ol className="flex flex-col divide-y rounded-xl border bg-card">
        {entries.map((entry) => (
          <li key={entry.id} className="px-5 py-3">
            <p>
              <span className="font-medium">{entry.actorName}</span>: {actionLabel(entry.action)}{" "}
              <span className="font-medium">{entry.targetLabel}</span>
            </p>
            {entry.reason && <p className="text-sm">Motivo: {entry.reason}</p>}
            <p className="text-sm text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
          </li>
        ))}
      </ol>
      <ListPagination path="/admin/registo" params={params} pagination={result} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/registo">) {
  return (
    <>
      <AdminHeading title="Registo de acções">
        As acções mais recentes da equipa, com autor, alvo, motivo e data. O registo só se lê: não
        pode ser editado nem apagado, nem por administradores.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Trail searchParams={searchParams} />
      </Suspense>
    </>
  );
}
