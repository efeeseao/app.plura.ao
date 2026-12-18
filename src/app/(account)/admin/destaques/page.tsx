import { io } from "next/cache";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { createFeature, endFeature, reviewFeature } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import {
  Actions,
  AdminCardGrid,
  AdminCardGridFallback,
  AdminHeading,
  Empty,
  Fold,
  Panel,
  Tag,
} from "@/features/admin/ui";
import { PeriodForm } from "@/features/featured/period-form";
import { type AdminFeature, adminFeatures, reachOfTargets } from "@/features/featured/queries";
import { durationLabel, featureState, featureStateLabels } from "@/features/featured/rules";
import { ensureFeaturesClosed } from "@/features/featured/store";
import { clickRate, dayOf } from "@/features/promotions/rules";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

const dayFormat = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

const number = (value: number) => value.toLocaleString("pt-PT");

const featureCard =
  "h-full p-4 wrap-anywhere [&_form_button]:h-auto [&_form_button]:min-h-8 [&_form_button]:max-w-full [&_form_button]:py-1.5 [&_form_button]:whitespace-normal";

function Heading({ feature }: { feature: AdminFeature }) {
  const { project } = feature;
  return (
    <div className="min-w-0">
      <h3 className="font-heading text-lg font-semibold break-words">
        {project.slug && project.status === "published" ? (
          <Link href={`/projectos/${project.slug}`} className="underline underline-offset-4">
            {project.name}
          </Link>
        ) : (
          project.name
        )}
      </h3>
      <p className="text-sm break-words text-muted-foreground">
        {project.owner.name} · {project.owner.email}
      </p>
    </div>
  );
}

function Period({ feature }: { feature: AdminFeature }) {
  if (!feature.startsAt || !feature.endsAt) {
    return null;
  }
  return (
    <p className="mt-2 text-sm">
      De {dayFormat.format(feature.startsAt)} a{" "}
      {dayFormat.format(new Date(feature.endsAt.getTime() - 1))}
    </p>
  );
}

function Reach({ reach }: { reach?: { views: number; clicks: number } }) {
  const views = reach?.views ?? 0;
  const clicks = reach?.clicks ?? 0;
  return (
    <p className="mt-2 text-sm text-muted-foreground tabular-nums" data-reach>
      {number(views)} {views === 1 ? "pessoa viu" : "pessoas viram"} · {number(clicks)}{" "}
      {clicks === 1 ? "clique" : "cliques"}
      {views > 0 && ` · taxa de cliques ${clickRate(views, clicks)}`}
    </p>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/admin/destaques">, "searchParams">) {
  await requireStaff("admin");
  await io();
  const now = new Date();
  const today = dayOf(now);
  await ensureFeaturesClosed();
  const params = await searchParams;
  const { requests, live, past } = await adminFeatures(now, {
    requests: pageNumber(params),
    live: pageNumber(params, "pagina-no-ar"),
    past: pageNumber(params, "pagina-terminados"),
  });
  const reach = await reachOfTargets([...live.items, ...past.items].map((feature) => feature.id));

  return (
    <>
      <section aria-labelledby="pedidos">
        <h2 id="pedidos" className="font-heading text-xl font-bold tracking-tight">
          Pedidos à espera
        </h2>
        {requests.total === 0 ? (
          <div className="mt-3">
            <Empty>Não há pedidos de destaque à espera.</Empty>
          </div>
        ) : (
          <AdminCardGrid className="mt-3" data-feature-requests>
            {requests.items.map((feature) => (
              <li key={feature.id}>
                <Panel className={featureCard}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <Heading feature={feature} />
                    <Tag>{durationLabel(feature.days)}</Tag>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Pedido a {dayFormat.format(feature.requestedAt)}
                  </p>
                  {feature.note && (
                    <p className="mt-2 text-sm break-words whitespace-pre-line">{feature.note}</p>
                  )}
                  {feature.project.status !== "published" && (
                    <p className="mt-2 text-sm font-medium text-destructive">
                      O projecto já não está publicado: este pedido só pode ser recusado.
                    </p>
                  )}
                  <Actions>
                    <Fold summary="Aprovar">
                      <PeriodForm
                        action={reviewFeature}
                        fields={{ id: feature.id, decision: "approve" }}
                        label="Aprovar o destaque"
                        today={today}
                        days={feature.days}
                      />
                    </Fold>
                    <Fold summary="Recusar" danger>
                      <DecisionForm
                        action={reviewFeature}
                        fields={{ id: feature.id, decision: "reject" }}
                        label="Recusar o pedido"
                        reason="Motivo, que o criador vai ler"
                        variant="destructive"
                      />
                    </Fold>
                  </Actions>
                </Panel>
              </li>
            ))}
          </AdminCardGrid>
        )}
        <ListPagination
          path="/admin/destaques"
          params={params}
          pagination={requests}
          label="Páginas de pedidos de destaque"
          anchor="pedidos"
        />
      </section>

      <section aria-labelledby="no-ar" className="mt-10">
        <h2 id="no-ar" className="font-heading text-xl font-bold tracking-tight">
          No ar e agendados
        </h2>
        {live.total === 0 ? (
          <div className="mt-3">
            <Empty>Nenhum projecto em destaque.</Empty>
          </div>
        ) : (
          <AdminCardGrid className="mt-3" data-feature-live>
            {live.items.map((feature) => {
              const state = featureState(feature, now);
              return (
                <li key={feature.id}>
                  <Panel className={featureCard}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Heading feature={feature} />
                      <Tag tone={state === "running" ? "good" : undefined}>
                        {featureStateLabels[state]}
                      </Tag>
                    </div>
                    <Period feature={feature} />
                    <Reach reach={reach.get(feature.id)} />
                    {feature.project.status !== "published" && (
                      <p className="mt-2 text-sm font-medium text-destructive">
                        O projecto não está publicado: o destaque não aparece.
                      </p>
                    )}
                    <Actions>
                      <Fold summary="Terminar agora" danger>
                        <DecisionForm
                          action={endFeature}
                          fields={{ id: feature.id }}
                          label="Terminar o destaque"
                          reason="Motivo, que o criador vai ler"
                          variant="destructive"
                        />
                      </Fold>
                    </Actions>
                  </Panel>
                </li>
              );
            })}
          </AdminCardGrid>
        )}
        <Panel className="mt-4">
          <h3 className="font-heading text-lg font-semibold">Destacar um projecto</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Para um destaque combinado fora do site, sem pedido. O criador é avisado.
          </p>
          <div className="mt-4">
            <PeriodForm
              action={createFeature}
              label="Pôr em destaque"
              today={today}
              days={7}
              withProject
            />
          </div>
        </Panel>
        <ListPagination
          path="/admin/destaques"
          params={params}
          pagination={live}
          pageKey="pagina-no-ar"
          label="Páginas de destaques no ar e agendados"
          anchor="no-ar"
        />
      </section>

      <section aria-labelledby="terminados" className="mt-10">
        <h2 id="terminados" className="font-heading text-xl font-bold tracking-tight">
          Terminados
        </h2>
        {past.total === 0 ? (
          <div className="mt-3">
            <Empty>Ainda nenhum destaque terminou.</Empty>
          </div>
        ) : (
          <AdminCardGrid className="mt-3" data-feature-past>
            {past.items.map((feature) => (
              <li key={feature.id}>
                <Panel className="h-full p-4 wrap-anywhere">
                  <Heading feature={feature} />
                  <Period feature={feature} />
                  <Reach reach={reach.get(feature.id)} />
                </Panel>
              </li>
            ))}
          </AdminCardGrid>
        )}
        <ListPagination
          path="/admin/destaques"
          params={params}
          pagination={past}
          pageKey="pagina-terminados"
          label="Páginas de destaques terminados"
          anchor="terminados"
        />
      </section>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/destaques">) {
  return (
    <>
      <AdminHeading title="Destaques">
        Projectos que pagam para aparecer nos espaços de destaque durante um período. O pagamento é
        combinado fora do site. Um destaque está sempre identificado como patrocinado e nunca entra
        no ranking nem muda a ordem dos projectos.
      </AdminHeading>
      <Suspense fallback={<AdminCardGridFallback />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
