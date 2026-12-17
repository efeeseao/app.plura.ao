import { Suspense } from "react";

import { Link } from "@/components/link";
import { AdminFallback, AdminHeading, Panel } from "@/features/admin/ui";
import { teamNumbers } from "@/features/insights/queries";
import { changeLabel, durationLabel, insightPeriods, periodOf } from "@/features/insights/rules";
import { requireStaff } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Números · Administração · Plura" };

const number = (value: number) => value.toLocaleString("pt-PT");
const percent = (value: number | null) => (value === null ? "sem dados" : `${value}%`);

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">
        <span className="font-heading text-2xl font-bold tabular-nums">{value}</span>
        {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
      </dd>
    </div>
  );
}

/** A row with its number written out and a bar for its size beside the largest row. */
function BarRow({
  label,
  count,
  of,
  detail,
}: {
  label: string;
  count: number;
  of: number;
  detail?: string;
}) {
  const width = of > 0 ? Math.max((count / of) * 100, count > 0 ? 1.5 : 0) : 0;
  return (
    <li className="grid gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:items-center">
      <span className="text-sm">{label}</span>
      <span className="flex items-center gap-3">
        <span aria-hidden="true" className="h-2.5 flex-1 rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
        </span>
        <span className="w-28 shrink-0 text-sm tabular-nums">
          <span className="font-semibold">{number(count)}</span>
          {detail && <span className="text-muted-foreground"> · {detail}</span>}
        </span>
      </span>
    </li>
  );
}

function Heading({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{children}</p>
    </>
  );
}

async function Numbers({ searchParams }: Pick<PageProps<"/admin/numeros">, "searchParams">) {
  await requireStaff();
  const days = periodOf((await searchParams).dias);
  const data = await teamNumbers(days);
  const { live, funnel, acquisition, engagement, review } = data;
  const moved = changeLabel(live.total, live.before);
  const first = funnel.steps[0]?.count ?? 0;
  const top = acquisition.sources[0]?.count ?? 0;
  return (
    <>
      <AdminHeading title="Números">
        Se o directório está vivo, até onde chegam as contas novas e como corre a revisão. Só
        contagens: nenhum nome nem email entra aqui.
      </AdminHeading>

      <nav aria-label="Período" className="mb-4 flex flex-wrap gap-2">
        {insightPeriods.map((period) => (
          <Link
            key={period}
            href={`/admin/numeros?dias=${period}`}
            aria-current={period === days ? "page" : undefined}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              period === days
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {period} dias
          </Link>
        ))}
      </nav>

      <Panel>
        <Heading title="Projectos com interacção">
          Projectos publicados que receberam, nos últimos {days} dias, pelo menos um apoio válido,
          um comentário ou um clique numa das suas ligações. É a medida principal: contas e
          projectos listados não dizem se a Plura é usada.
        </Heading>
        <dl className="mt-4 grid gap-4 sm:grid-cols-4" data-numbers="live">
          <Stat
            label="Com interacção"
            value={number(live.total)}
            detail={[
              `${percent(live.share)} dos ${number(live.published)} publicados`,
              moved && `${moved} do que nos ${days} dias anteriores`,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <Stat label="Com apoios" value={number(live.voted)} />
          <Stat label="Com comentários" value={number(live.commented)} />
          <Stat label="Com cliques" value={number(live.clicked)} />
        </dl>
      </Panel>

      <Panel className="mt-4">
        <Heading title="Activação">
          Até onde chegaram as pessoas que criaram conta nos últimos {days} dias. A percentagem é
          sobre quem deu o passo anterior. A equipa não conta.
        </Heading>
        {first === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nenhuma conta nova neste período.</p>
        ) : (
          <>
            <ol className="mt-4 flex flex-col gap-3" data-numbers="funnel">
              {funnel.steps.map((step) => (
                <BarRow
                  key={step.label}
                  label={step.label}
                  count={step.count}
                  of={first}
                  detail={step.ofPrevious === null ? undefined : `${step.ofPrevious}%`}
                />
              ))}
            </ol>
            {funnel.drop && (
              <p className="mt-4 text-sm" data-numbers="drop">
                <span className="font-semibold">Onde mais se perde:</span> entre &quot;
                {funnel.drop.from}&quot; e &quot;{funnel.drop.to}&quot;,{" "}
                {funnel.drop.lost === 1 ? "1 pessoa" : `${number(funnel.drop.lost)} pessoas`}.
              </p>
            )}
          </>
        )}
      </Panel>

      <Panel className="mt-4">
        <Heading title="Como nos conheceram">
          O que respondeu, nas boas-vindas, quem as concluiu nos últimos {days} dias.
        </Heading>
        {acquisition.answered === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nenhuma resposta neste período.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3" data-numbers="acquisition">
            {acquisition.sources.map((source) => (
              <BarRow
                key={source.label}
                label={source.label}
                count={source.count}
                of={top}
                detail={percent(source.share)}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="mt-4">
        <Heading title="Envolvimento">
          O que os visitantes fizeram nas páginas dos projectos nos últimos {days} dias. Uma visita
          é uma pessoa num dia; um clique é um clique tentado, não uma visita confirmada ao destino.
        </Heading>
        <dl className="mt-4 grid gap-4 sm:grid-cols-4" data-numbers="engagement">
          <Stat label="Visitas a projectos" value={number(engagement.visits)} />
          <Stat
            label="Cliques nas ligações"
            value={number(engagement.clicks)}
            detail={
              engagement.clicksPerVisit === null
                ? undefined
                : `${engagement.clicksPerVisit} por 100 visitas`
            }
          />
          <Stat
            label="Apoios válidos"
            value={number(engagement.supports)}
            detail={
              engagement.supportsPerVisit === null
                ? undefined
                : `${engagement.supportsPerVisit} por 100 visitas`
            }
          />
          <Stat label="Comentários" value={number(engagement.comments)} />
        </dl>
      </Panel>

      <Panel className="mt-4">
        <Heading title="Revisão">
          As decisões da equipa sobre projectos novos nos últimos {days} dias, e o que espera agora.
        </Heading>
        <dl className="mt-4 grid gap-4 sm:grid-cols-4" data-numbers="review">
          <Stat
            label="Tempo até à decisão"
            value={review.medianTime === null ? "sem dados" : durationLabel(review.medianTime)}
            detail={
              review.measured === 0
                ? undefined
                : `mediana de ${number(review.measured)} ${review.measured === 1 ? "decisão" : "decisões"}`
            }
          />
          <Stat
            label="Decisões"
            value={number(review.decided)}
            detail={`${number(review.approved)} aprovados · ${number(review.changes)} com alterações pedidas`}
          />
          <Stat
            label="Rejeitados"
            value={number(review.rejected)}
            detail={
              review.rejectedShare === null ? undefined : `${review.rejectedShare}% das decisões`
            }
          />
          <Stat
            label="À espera agora"
            value={number(review.waiting)}
            detail={
              review.oldestWait === null
                ? undefined
                : `o mais antigo há ${durationLabel(review.oldestWait)}`
            }
          />
        </dl>
        <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
          O tempo conta-se do envio até à decisão. Um projecto enviado outra vez depois de uma
          decisão deixa de permitir medir a ronda anterior, que fica de fora.
        </p>
      </Panel>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/numeros">) {
  return (
    <Suspense fallback={<AdminFallback />}>
      <Numbers searchParams={searchParams} />
    </Suspense>
  );
}
