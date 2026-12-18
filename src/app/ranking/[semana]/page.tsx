import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ClosedList } from "@/features/ranking/closed-list";
import { closedRanking, ensureWeeksClosed } from "@/features/ranking/queries";
import {
  nextWeek,
  previousWeek,
  RANKING_TIME_ZONE_LABEL,
  weekDates,
  weekFromKey,
  weekOf,
  weekTitle,
} from "@/features/ranking/week";
import { pageNumber } from "@/lib/pagination";
import { hiddenFromSearch, pageMeta } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/ranking/[semana]">): Promise<Metadata> {
  const { semana } = await params;
  const week = weekFromKey(semana);
  if (!week) {
    return { title: "Semana não encontrada · Plura", ...hiddenFromSearch };
  }
  return pageMeta({
    title: `Ranking da ${weekTitle(week).toLowerCase()}`,
    description: `Os anúncios mais apoiados na Plura de ${weekDates(week)}.`,
    path: `/ranking/${week.key}`,
  });
}

const dateTime = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Luanda",
});

async function Week({ params, searchParams }: PageProps<"/ranking/[semana]">) {
  const { semana } = await params;
  const week = weekFromKey(semana);
  if (!week) {
    notFound();
  }
  // Before the clock is read: this also tells Next.js the page is made per request.
  await ensureWeeksClosed();
  const current = weekOf(new Date());
  // The week in progress has one address: the live ranking.
  if (week.key === current.key) {
    redirect("/ranking");
  }
  if (week.start.getTime() > current.start.getTime()) {
    notFound();
  }
  const search = await searchParams;
  const ranking = await closedRanking(week.key, pageNumber(search));
  const before = previousWeek(week);
  const after = nextWeek(week);
  return (
    <>
      <header>
        <p className="text-sm font-medium text-muted-foreground">Ranking semanal</p>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">{weekTitle(week)}</h1>
        <p className="mt-1 text-muted-foreground">
          {weekDates(week)}, {RANKING_TIME_ZONE_LABEL}.
          {ranking && <> Fechada em {dateTime.format(ranking.closedAt)}: não volta a mudar.</>}
        </p>
      </header>
      {ranking && ranking.entries.length > 0 ? (
        <ClosedList entries={ranking.entries} />
      ) : (
        <p className="rounded-xl border border-dashed px-5 py-10 text-center text-muted-foreground">
          Nesta semana não houve anúncios no ranking.
        </p>
      )}
      {ranking && (
        <ListPagination path={`/ranking/${week.key}`} params={search} pagination={ranking} />
      )}
      <nav aria-label="Outras semanas" className="flex flex-wrap justify-between gap-3 text-sm">
        <Link href={`/ranking/${before.key}`} className="font-medium underline underline-offset-4">
          {weekTitle(before)}
        </Link>
        <Link
          href={after.key === current.key ? "/ranking" : `/ranking/${after.key}`}
          className="font-medium underline underline-offset-4"
        >
          {after.key === current.key ? "Semana em curso" : weekTitle(after)}
        </Link>
      </nav>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/ranking/[semana]">) {
  return (
    <ProjectShell narrow>
      <div className="flex flex-col gap-6">
        <Suspense fallback={<ProjectFallback />}>
          <Week params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </ProjectShell>
  );
}
