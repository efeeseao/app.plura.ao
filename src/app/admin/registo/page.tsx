import { Suspense } from "react";

import { auditTrail } from "@/features/admin/queries";
import { actionLabel } from "@/features/admin/rules";
import { AdminFallback, AdminHeading, Empty, formatDateTime } from "@/features/admin/ui";
import { requireStaff } from "@/lib/session";

async function Trail() {
  await requireStaff();
  const entries = await auditTrail();
  if (entries.length === 0) {
    return <Empty>Ainda não há acções registadas.</Empty>;
  }
  return (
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
  );
}

export default function Page() {
  return (
    <>
      <AdminHeading title="Registo de acções">
        As últimas 100 acções da equipa, com autor, alvo, motivo e data. O registo só se lê: não
        pode ser editado nem apagado, nem por administradores.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Trail />
      </Suspense>
    </>
  );
}
