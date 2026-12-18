import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { setLaunch, setMaintenance, setReview } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminCounts } from "@/features/admin/queries";
import {
  announcementReviewIsOn,
  maintenanceForced,
  maintenanceIsOn,
  reviewIsOn,
} from "@/features/admin/settings";
import { AdminFallback, AdminHeading, Panel, Tag } from "@/features/admin/ui";
import { LaunchForm } from "@/features/launch/launch-form";
import { isBeforeLaunch, luandaLabel, toLuandaInput } from "@/features/launch/rules";
import { launchDate } from "@/features/launch/settings";
import { platformTraffic } from "@/features/metrics/queries";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";

async function Content() {
  const user = await requireStaff();
  const [counts, reviewOn, announcementReviewOn, maintenanceOn, traffic, launch, waiting] =
    await Promise.all([
      adminCounts(),
      reviewIsOn(),
      announcementReviewIsOn(),
      maintenanceIsOn(),
      platformTraffic(),
      launchDate(),
      db().waitlistEntry.count(),
    ]);
  const now = new Date();
  const beforeLaunch = isBeforeLaunch(launch, now);
  const tiles = [
    {
      href: "/admin/revisao",
      value: counts.queue,
      label: "Projectos e alterações em revisão",
    },
    { href: "/admin/anuncios", value: counts.announcements, label: "Anúncios em revisão" },
    {
      href: "/admin/denuncias",
      value: counts.targetReports,
      label: "Projectos e perfis denunciados",
    },
    { href: "/admin/comentarios", value: counts.reports, label: "Comentários denunciados" },
    ...(user.role === "admin"
      ? [
          { href: "/admin/destaques", value: counts.features, label: "Pedidos de destaque" },
          { href: "/admin/projectos", value: counts.hiddenProjects, label: "Projectos ocultados" },
          { href: "/admin/utilizadores", value: counts.members, label: "Contas registadas" },
        ]
      : []),
  ];
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.href} className="min-w-0">
            <Link
              href={tile.href}
              className="flex h-full flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex items-start justify-between gap-2 text-sm text-pretty text-muted-foreground">
                {tile.label}
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
              </span>
              <span className="font-heading text-3xl font-bold tabular-nums">{tile.value}</span>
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
          <h2 className="font-heading text-lg font-semibold">Abertura do site</h2>
          <Tag tone={beforeLaunch ? "bad" : "good"}>{beforeLaunch ? "Por abrir" : "Aberto"}</Tag>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {beforeLaunch && launch
            ? `O site abre sozinho a ${luandaLabel(launch)}, hora de Luanda. Até lá só entram a equipa e quem foi convidado: os outros vêem a contagem decrescente e podem deixar o email.`
            : "O site está aberto a todos. Marcar uma data futura fecha-o até lá a quem não é da equipa."}{" "}
          {waiting > 0 && (
            <Link href="/admin/lista-de-espera" className="underline underline-offset-4">
              {waiting === 1
                ? "1 pessoa na lista de espera"
                : `${waiting} pessoas na lista de espera`}
            </Link>
          )}
        </p>
        {user.role === "admin" && (
          <div className="mt-4 flex flex-col gap-4">
            <LaunchForm
              action={setLaunch}
              current={beforeLaunch && launch ? toLuandaInput(launch) : undefined}
              earliest={toLuandaInput(now)}
            />
            {beforeLaunch && (
              <DecisionForm
                action={setLaunch}
                fields={{ open: "now" }}
                label="Abrir o site agora"
                confirmWord="ABRIR"
              />
            )}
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
