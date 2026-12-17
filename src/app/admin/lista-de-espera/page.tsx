import { Suspense } from "react";

import { notifyWaitlist } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { AdminFallback, AdminHeading, Empty, Panel, Tag } from "@/features/admin/ui";
import { isBeforeLaunch } from "@/features/launch/rules";
import { launchDate } from "@/features/launch/settings";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Lista de espera · Administração · Plura" };

const SHOWN = 200;
const when = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Luanda",
});

async function Content() {
  await requireStaff("admin");
  const [total, pending, entries, launch] = await Promise.all([
    db().waitlistEntry.count(),
    db().waitlistEntry.count({ where: { notifiedAt: null } }),
    db().waitlistEntry.findMany({ orderBy: { createdAt: "desc" }, take: SHOWN }),
    launchDate(),
  ]);
  const beforeLaunch = isBeforeLaunch(launch, new Date());
  return (
    <>
      <AdminHeading title="Lista de espera">
        Quem deixou o email na página de contagem decrescente para ser avisado da abertura.
      </AdminHeading>
      <Panel>
        <p>
          <span className="font-heading text-2xl font-bold">{total}</span>{" "}
          {total === 1 ? "endereço" : "endereços"}, {pending} por avisar.
        </p>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {beforeLaunch
            ? "O aviso só se envia depois de o site abrir, porque o email diz que já abriu."
            : "Cada endereço recebe um único email. O envio vai em grupos de 100: carregue outra vez enquanto houver gente por avisar."}
        </p>
        <div className="mt-4 flex flex-wrap items-start gap-3">
          {!beforeLaunch && pending > 0 && (
            <DecisionForm
              action={notifyWaitlist}
              fields={{}}
              label="Avisar que a Plura abriu"
              confirmWord="AVISAR"
              variant="default"
            />
          )}
          {total > 0 && (
            <a
              href="/admin/lista-de-espera/exportar"
              className="rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Descarregar em CSV
            </a>
          )}
        </div>
      </Panel>
      {entries.length === 0 ? (
        <div className="mt-4">
          <Empty>Ainda ninguém deixou o email.</Empty>
        </div>
      ) : (
        <Panel className="mt-4">
          <ul className="flex flex-col divide-y" data-waitlist="list">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0"
              >
                <span className="min-w-0 break-all">{entry.email}</span>
                <span className="flex items-center gap-3 text-sm text-muted-foreground">
                  {entry.notifiedAt && <Tag tone="good">Avisado</Tag>}
                  {when.format(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
          {total > SHOWN && (
            <p className="mt-3 text-sm text-muted-foreground">
              Mostram-se os {SHOWN} mais recentes. O ficheiro CSV tem todos.
            </p>
          )}
        </Panel>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<AdminFallback />}>
      <Content />
    </Suspense>
  );
}
