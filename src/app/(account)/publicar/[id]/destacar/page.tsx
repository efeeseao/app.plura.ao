import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FormButton } from "@/components/form-button";
import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { cancelFeatureRequest } from "@/features/featured/actions";
import { featuresOf, reachOfTargets } from "@/features/featured/queries";
import { FeatureRequestForm } from "@/features/featured/request-form";
import {
  durationLabel,
  featureState,
  featureStateLabels,
  requestRefusal,
} from "@/features/featured/rules";
import { ensureFeaturesClosed } from "@/features/featured/store";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { db } from "@/lib/db";
import { pageNumber } from "@/lib/pagination";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Destacar · Plura",
  robots: { index: false, follow: false },
};

const dayFormat = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

async function Feature({ params, searchParams }: PageProps<"/publicar/[id]/destacar">) {
  const user = await requireOnboardedUser();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const project = await db().project.findFirst({
    where: { id, ownerId: user.id },
    select: { id: true, name: true, status: true },
  });
  if (!project) {
    notFound();
  }
  await ensureFeaturesClosed();
  const now = new Date();
  const [history, standing] = await Promise.all([
    featuresOf(project.id, pageNumber(search)),
    db().feature.findMany({
      where: {
        projectId: project.id,
        OR: [{ status: "requested" }, { status: "approved", endsAt: { gt: now } }],
      },
      select: { status: true, startsAt: true, endsAt: true },
    }),
  ]);
  const features = history.items;
  const reach = await reachOfTargets(features.map((feature) => feature.id));
  const blocked = requestRefusal(project, standing, now);

  return (
    <>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos/meus" className="underline underline-offset-4">
            Os meus projectos
          </Link>{" "}
          · {project.name}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">Destacar</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          Publicar na Plura é gratuito e continua a ser. O destaque é um serviço pago à parte: o
          projecto aparece na página inicial, no topo de explorar e da sua categoria durante o
          período combinado, sempre identificado como patrocinado.
        </p>
      </div>

      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h2 className="font-heading text-xl font-bold tracking-tight">Pedir um destaque</h2>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm text-pretty text-muted-foreground">
          <li>Envia o pedido e a equipa da Plura contacta-o para combinar o valor e as datas.</li>
          <li>O pagamento é tratado directamente com a equipa, fora do site.</li>
          <li>
            O destaque não dá votos, não entra no ranking e não muda a ordem dos projectos.{" "}
            <Link href="/patrocinadores#destaque" className="underline underline-offset-4">
              Ver as regras
            </Link>
            .
          </li>
        </ul>
        <div className="mt-5">
          {blocked ? (
            <p className="rounded-lg border bg-background px-4 py-3 text-sm">{blocked}</p>
          ) : (
            <FeatureRequestForm projectId={project.id} />
          )}
        </div>
      </section>

      {features.length > 0 && (
        <section>
          <h2 className="font-heading text-xl font-bold tracking-tight">
            Destaques deste projecto
          </h2>
          <ul className="mt-3 flex flex-col gap-3" data-features>
            {features.map((feature) => {
              const state = featureState(feature, now);
              const numbers = reach.get(feature.id);
              return (
                <li key={feature.id} className="rounded-xl border bg-card p-4">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{featureStateLabels[state]}</span>
                    <span>
                      {feature.startsAt && feature.endsAt
                        ? `de ${dayFormat.format(feature.startsAt)} a ${dayFormat.format(new Date(feature.endsAt.getTime() - 1))}`
                        : `${durationLabel(feature.days)}, pedido a ${dayFormat.format(feature.requestedAt)}`}
                    </span>
                  </p>
                  {(state === "running" || state === "ended") && (
                    <p className="mt-1.5 text-sm tabular-nums">
                      {(numbers?.views ?? 0).toLocaleString("pt-PT")} pessoas viram o destaque ·{" "}
                      {(numbers?.clicks ?? 0).toLocaleString("pt-PT")} cliques
                    </p>
                  )}
                  {feature.reviewNote && (
                    <p className="mt-2 rounded-lg border border-coral/60 bg-coral/10 px-3 py-2 text-sm">
                      <span className="font-semibold">Nota da equipa:</span> {feature.reviewNote}
                    </p>
                  )}
                  {state === "requested" && (
                    <form action={cancelFeatureRequest} className="mt-3">
                      <input type="hidden" name="id" value={feature.id} />
                      <FormButton variant="outline" size="sm">
                        Cancelar o pedido
                      </FormButton>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
          <ListPagination
            path={`/publicar/${project.id}/destacar`}
            params={search}
            pagination={history}
          />
        </section>
      )}
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/publicar/[id]/destacar">) {
  return (
    <ProjectShell narrow>
      <Suspense fallback={<ProjectFallback />}>
        <Feature params={params} searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
