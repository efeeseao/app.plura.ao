import Link from "next/link";
import { Suspense } from "react";

import { setReview } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminCounts } from "@/features/admin/queries";
import { reviewIsOn } from "@/features/admin/settings";
import { AdminFallback, AdminHeading, Panel, Tag } from "@/features/admin/ui";
import { requireStaff } from "@/lib/session";

async function Content() {
  const user = await requireStaff();
  const [counts, reviewOn] = await Promise.all([adminCounts(), reviewIsOn()]);
  const tiles = [
    {
      href: "/admin/revisao",
      value: counts.queue,
      label: "projectos e alterações à espera de revisão",
    },
    {
      href: "/admin/denuncias",
      value: counts.targetReports,
      label: "projectos e perfis denunciados",
    },
    { href: "/admin/comentarios", value: counts.reports, label: "comentários denunciados" },
    ...(user.role === "admin"
      ? [
          { href: "/admin/projectos", value: counts.hiddenProjects, label: "projectos ocultados" },
          { href: "/admin/utilizadores", value: counts.members, label: "contas" },
        ]
      : []),
  ];
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <Link
              href={tile.href}
              className="block rounded-xl border bg-card p-5 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="block font-heading text-3xl font-bold tabular-nums">
                {tile.value}
              </span>
              <span className="text-sm text-muted-foreground">{tile.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Panel className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-lg font-semibold">Revisão de projectos</h2>
          <Tag tone={reviewOn ? "good" : "bad"}>{reviewOn ? "Ligada" : "Desligada"}</Tag>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {reviewOn
            ? "Um projecto novo espera pela equipa antes de ficar público, excepto os de criadores de confiança."
            : "Um projecto novo fica público assim que é enviado."}{" "}
          Mudar isto não retira do ar o que já está publicado.
        </p>
        {user.role === "admin" && (
          <div className="mt-4">
            <DecisionForm
              action={setReview}
              fields={{ review: reviewOn ? "off" : "on" }}
              label={reviewOn ? "Desligar a revisão" : "Ligar a revisão"}
            />
          </div>
        )}
      </Panel>
    </>
  );
}

export default function Page() {
  return (
    <>
      <AdminHeading title="Administração">
        O que espera pela equipa. Tudo o que aqui se decide fica no registo de acções.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Content />
      </Suspense>
    </>
  );
}
