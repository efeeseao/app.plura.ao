import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { favoriteTotals } from "@/features/favorites/queries";
import { featuresOf, reachOfTargets } from "@/features/featured/queries";
import { projectMetrics, type Totals } from "@/features/metrics/queries";
import { linkOfField, sourceLabel } from "@/features/metrics/rules";
import { VisitsChart } from "@/features/metrics/visits-chart";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { clickRate } from "@/features/promotions/rules";
import { db } from "@/lib/db";
import { pageNumber, slicePage } from "@/lib/pagination";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Métricas · Plura",
  robots: { index: false, follow: false },
};

const number = (value: number) => value.toLocaleString("pt-PT");

const featureDay = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

function Tile({ label, totals }: { label: string; totals: Totals }) {
  return (
    <div className="rounded-2xl border bg-card px-5 py-5" data-tile={label}>
      <h2 className="text-sm font-medium text-muted-foreground">{label}</h2>
      <p className="mt-1">
        <span className="font-heading text-4xl font-extrabold tracking-tight tabular-nums">
          {number(totals.week)}
        </span>{" "}
        <span className="text-sm text-muted-foreground">nos últimos 7 dias</span>
      </p>
      <p className="mt-1 text-sm text-muted-foreground tabular-nums">
        {number(totals.month)} em 30 dias · {number(totals.total)} desde sempre
      </p>
    </div>
  );
}

async function Metrics({ params, searchParams }: PageProps<"/publicar/[id]/metricas">) {
  const user = await requireOnboardedUser();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const project = await db().project.findFirst({
    where: { id, ownerId: user.id, publishedAt: { not: null } },
    select: {
      id: true,
      name: true,
      mainUrl: true,
      storeUrl: true,
      sourceUrl: true,
      demoUrl: true,
      docsUrl: true,
      otherUrl: true,
      videoUrl: true,
    },
  });
  if (!project) {
    notFound();
  }
  const now = new Date();
  const [metrics, favorites, history] = await Promise.all([
    projectMetrics(project.id),
    favoriteTotals(project.id),
    featuresOf(project.id, pageNumber(search, "pagina-destaques"), now),
  ]);
  const featured = history.items;
  const sources = slicePage(metrics.sources, pageNumber(search));
  const reach = await reachOfTargets(featured.map((feature) => feature.id));
  const shown = new Set(
    Object.entries(linkOfField)
      .filter(([field]) => Boolean(project[field as keyof typeof linkOfField]))
      .map(([, key]) => key as string),
  );
  // A link taken off the page keeps its row while it still has clicks to show.
  const links = metrics.links.filter((link) => shown.has(link.key) || link.total > 0);
  const monthVisits = metrics.visits.month;

  return (
    <>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos/meus" className="underline underline-offset-4">
            Os meus projectos
          </Link>{" "}
          · {project.name}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">Métricas</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          Quantas pessoas viram a página do projecto e quantas seguiram as suas ligações. Só você vê
          estes números.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Tile label="Visitas à página" totals={metrics.visits} />
        <Tile label="Cliques nas ligações" totals={metrics.clicks} />
        <Tile label="Guardado nos favoritos" totals={favorites} />
      </div>

      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h2 className="font-heading text-xl font-bold tracking-tight">Visitas por dia</h2>
        <p className="mt-1 text-sm text-muted-foreground">Últimos 30 dias, hora de Luanda.</p>
        <div className="mt-5">
          <VisitsChart daily={metrics.daily} />
        </div>
        <ListPagination
          path={`/publicar/${project.id}/metricas`}
          params={search}
          pagination={history}
          pageKey="pagina-destaques"
          label="Páginas de métricas dos destaques"
        />
      </section>

      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h2 className="font-heading text-xl font-bold tracking-tight">Cliques por ligação</h2>
        {links.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">O projecto ainda não tem ligações.</p>
        ) : (
          <table className="mt-3 w-full text-left text-sm tabular-nums" data-links>
            <thead>
              <tr className="border-b text-muted-foreground">
                <th scope="col" className="py-2 font-medium">
                  Ligação
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  7 dias
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  30 dias
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.key} className="border-b last:border-0">
                  <th scope="row" className="py-2 font-medium">
                    {link.label}
                  </th>
                  <td className="py-2 text-right">{number(link.week)}</td>
                  <td className="py-2 text-right">{number(link.month)}</td>
                  <td className="py-2 text-right">{number(link.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h2 className="font-heading text-xl font-bold tracking-tight">De onde vêm as visitas</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Últimos 30 dias. De outros sites guarda-se só o domínio.
        </p>
        {metrics.sources.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Ainda sem visitas neste período.</p>
        ) : (
          <ol className="mt-4 flex flex-col gap-3" data-sources>
            {sources.items.map((item) => (
              <li key={item.source}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 font-medium break-words">
                    {sourceLabel(item.source)}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {number(item.visits)} ·{" "}
                    {Math.round((item.visits / Math.max(1, monthVisits)) * 100)}%
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(item.visits / Math.max(1, monthVisits)) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
        <ListPagination
          path={`/publicar/${project.id}/metricas`}
          params={search}
          pagination={sources}
          label="Páginas de origens das visitas"
        />
      </section>

      {featured.length > 0 && (
        <section
          className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7"
          data-feature-metrics
        >
          <h2 className="font-heading text-xl font-bold tracking-tight">Destaque</h2>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            Quantas pessoas tiveram o projecto à frente nos espaços de destaque e quantas clicaram
            para o abrir.
          </p>
          <table className="mt-4 w-full text-left text-sm tabular-nums">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th scope="col" className="py-2 font-medium">
                  Período
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Pessoas que viram
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Cliques
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Taxa de cliques
                </th>
              </tr>
            </thead>
            <tbody>
              {featured.map((feature) => {
                const numbers = reach.get(feature.id) ?? { views: 0, clicks: 0 };
                return (
                  <tr key={feature.id} className="border-b last:border-b-0">
                    <th scope="row" className="py-2 pr-3 font-medium">
                      {featureDay.format(feature.startsAt ?? feature.requestedAt)} a{" "}
                      {featureDay.format(
                        new Date((feature.endsAt ?? feature.requestedAt).getTime() - 1),
                      )}
                    </th>
                    <td className="py-2 text-right">{numbers.views.toLocaleString("pt-PT")}</td>
                    <td className="py-2 text-right">{numbers.clicks.toLocaleString("pt-PT")}</td>
                    <td className="py-2 text-right">
                      {clickRate(numbers.views, numbers.clicks) || "sem dados"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <section className="text-sm text-pretty text-muted-foreground">
        <h2 className="font-heading text-base font-semibold text-foreground">Como contamos</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
          <li>Cada pessoa conta uma vez por dia, e uma vez por dia em cada ligação.</li>
          <li>
            As suas visitas, as dos criadores creditados e as da equipa da Plura não contam, nem as
            de motores de busca e outros programas.
          </li>
          <li>
            Não guardamos endereços nem cookies: quem visita é reduzido a um código que muda todos
            os dias. Por isso várias pessoas na mesma rede e com o mesmo navegador podem contar como
            uma.
          </li>
          <li>
            Dos favoritos vê só quantas pessoas guardaram o projecto, nunca quem: a lista de cada
            pessoa é privada.
          </li>
          <li>A contagem começou quando as métricas chegaram à Plura; não há números de antes.</li>
        </ul>
      </section>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/publicar/[id]/metricas">) {
  return (
    <ProjectShell narrow>
      <Suspense fallback={<ProjectFallback />}>
        <Metrics params={params} searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
