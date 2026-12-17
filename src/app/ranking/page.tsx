import { type Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CommentCount } from "@/features/comments/comment-count";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ProjectRow } from "@/features/projects/project-row";
import { closedWeeks, ensureWeeksClosed, liveRanking } from "@/features/ranking/queries";
import { RANKING_TIME_ZONE_LABEL, timeLeft, weekDates, weekTitle } from "@/features/ranking/week";
import { voteContext } from "@/features/votes/queries";
import { VoteControl } from "@/features/votes/vote-control";
import { WEEKLY_BADGE_MIN_UPVOTES } from "@/lib/project-badges";

export const metadata: Metadata = {
  title: "Ranking semanal · Plura",
  description:
    "Os projectos publicados esta semana na Plura, pela ordem dos votos da comunidade, e as semanas anteriores.",
  alternates: { canonical: "/ranking" },
};

async function Past() {
  const weeks = await closedWeeks();
  return (
    <section>
      <h2 className="font-heading text-lg font-bold tracking-tight">Semanas anteriores</h2>
      {weeks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Ainda não fechou nenhuma semana com projectos.
        </p>
      ) : (
        <ul className="-mx-2 mt-2">
          {weeks.map(({ week, winner }) => (
            <li key={week.key}>
              <Link
                href={`/ranking/${week.key}`}
                className="block rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="block font-medium">{weekTitle(week)}</span>
                {winner && <span className="block text-muted-foreground">1.º {winner}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Rules() {
  return (
    <section>
      <h2 className="font-heading text-lg font-bold tracking-tight">Como funciona</h2>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-pretty text-muted-foreground">
        <li>Entram os projectos publicados de segunda a domingo, {RANKING_TIME_ZONE_LABEL}.</li>
        <li>
          A ordem é o saldo dos votos. Em caso de empate, ganha quem tem mais votos a favor e,
          depois, quem foi publicado primeiro.
        </li>
        <li>
          No fecho, os dez primeiros ganham um distintivo, desde que tenham pelo menos{" "}
          {WEEKLY_BADGE_MIN_UPVOTES} votos a favor.
        </li>
        <li>Uma semana fechada não volta a mudar.</li>
      </ul>
    </section>
  );
}

async function Live() {
  await ensureWeeksClosed();
  const { week, projects } = await liveRanking();
  const context = await voteContext(projects.map((project) => project.id));
  return (
    <>
      <header>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Ranking da semana</h1>
        <p className="mt-1 text-muted-foreground">
          {weekTitle(week)}: {weekDates(week)}. Fecha daqui a {timeLeft(week, new Date())},{" "}
          {RANKING_TIME_ZONE_LABEL}.
        </p>
      </header>
      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed px-5 py-10 text-center text-muted-foreground">
          Ainda não foi publicado nenhum projecto esta semana. O primeiro a chegar abre o ranking.
        </p>
      ) : (
        <ol className="flex flex-col">
          {projects.map((project, index) => (
            <li key={project.id}>
              <ProjectRow
                project={project}
                rank={index + 1}
                vote={
                  <>
                    <CommentCount slug={project.slug} count={project.commentCount} />
                    <VoteControl
                      projectId={project.id}
                      projectName={project.name}
                      score={project.score}
                      vote={context.votes.get(project.id) ?? 0}
                      own={project.ownerId === context.viewerId}
                    />
                  </>
                }
              />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function Page() {
  return (
    <ProjectShell>
      <Columns
        asideLabel="Sobre o ranking"
        aside={
          <>
            <Rules />
            <Suspense fallback={null}>
              <Past />
            </Suspense>
          </>
        }
      >
        <Suspense fallback={<ProjectFallback />}>
          <Live />
        </Suspense>
      </Columns>
    </ProjectShell>
  );
}
