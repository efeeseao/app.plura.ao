import { Suspense } from "react";

import { Link } from "@/components/link";
import { setMaintenance, setReview } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminCounts } from "@/features/admin/queries";
import {
  announcementReviewIsOn,
  maintenanceForced,
  maintenanceIsOn,
  reviewIsOn,
} from "@/features/admin/settings";
import { AdminFallback, AdminHeading, Panel, Tag } from "@/features/admin/ui";
import { platformTraffic } from "@/features/metrics/queries";
import { requireStaff } from "@/lib/session";

async function Content() {
  const user = await requireStaff();
  const [counts, reviewOn, announcementReviewOn, maintenanceOn, traffic] = await Promise.all([
    adminCounts(),
    reviewIsOn(),
    announcementReviewIsOn(),
    maintenanceIsOn(),
    platformTraffic(),
  ]);
  const tiles = [
    {
      href: "/admin/revisao",
      value: counts.queue,
      label: "projectos e alterações à espera de revisão",
    },
    { href: "/admin/anuncios", value: counts.announcements, label: "anúncios à espera de revisão" },
    {
      href: "/admin/denuncias",
      value: counts.targetReports,
      label: "projectos e perfis denunciados",
    },
    { href: "/admin/comentarios", value: counts.reports, label: "comentários denunciados" },
    ...(user.role === "admin"
      ? [
          { href: "/admin/destaques", value: counts.features, label: "pedidos de destaque" },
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
        <h2 className="font-heading text-lg font-semibold">Tráfego dos projectos</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Visitas às páginas dos projectos e cliques nas suas ligações, em toda a Plura. Uma por
          pessoa por dia, sem contar criadores, equipa nem robôs.
        </p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2" data-traffic>
          {[
            { label: "Visitas", numbers: traffic.visits },
            { label: "Cliques nas ligações", numbers: traffic.clicks },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-sm text-muted-foreground">{item.label}</dt>
              <dd className="mt-0.5">
                <span className="font-heading text-2xl font-bold tabular-nums">
                  {item.numbers.week.toLocaleString("pt-PT")}
                </span>{" "}
                <span className="text-sm text-muted-foreground">
                  em 7 dias · {item.numbers.month.toLocaleString("pt-PT")} em 30 dias
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel className="mt-4">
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

      <Panel className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-lg font-semibold">Revisão de anúncios</h2>
          <Tag tone={announcementReviewOn ? "good" : "bad"}>
            {announcementReviewOn ? "Ligada" : "Desligada"}
          </Tag>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {announcementReviewOn
            ? "Um anúncio espera pela equipa antes de entrar no ranking, excepto os de criadores de confiança. Conta para a semana em que é aprovado."
            : "Um anúncio entra no ranking da semana assim que é enviado."}{" "}
          Este interruptor é independente do dos projectos.
        </p>
        {user.role === "admin" && (
          <div className="mt-4">
            <DecisionForm
              action={setReview}
              fields={{ which: "announcements", review: announcementReviewOn ? "off" : "on" }}
              label={
                announcementReviewOn
                  ? "Desligar a revisão de anúncios"
                  : "Ligar a revisão de anúncios"
              }
            />
          </div>
        )}
      </Panel>

      <Panel className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-heading text-lg font-semibold">Modo de manutenção</h2>
          <Tag tone={maintenanceOn ? "bad" : "good"}>{maintenanceOn ? "Ligado" : "Desligado"}</Tag>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {maintenanceOn
            ? "O site está fechado: quem não é da equipa vê o aviso de manutenção e não consegue publicar, votar nem comentar."
            : "O site está aberto a todos."}{" "}
          A equipa continua a entrar e a usar o site. Demora alguns segundos a fazer efeito.
        </p>
        {maintenanceForced() ? (
          <p className="mt-3 text-sm font-medium">
            Ligado pela configuração do servidor (MAINTENANCE_MODE): não se desliga aqui.
          </p>
        ) : (
          user.role === "admin" && (
            <div className="mt-4">
              <DecisionForm
                action={setMaintenance}
                fields={{ maintenance: maintenanceOn ? "off" : "on" }}
                label={maintenanceOn ? "Terminar a manutenção" : "Pôr o site em manutenção"}
                variant={maintenanceOn ? "outline" : "destructive"}
              />
            </div>
          )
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
