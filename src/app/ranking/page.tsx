import { type Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AnnouncementRow } from "@/features/announcements/announcement-row";
import { supportContext, weekAnnouncements } from "@/features/announcements/queries";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { closedWeeks, ensureWeeksClosed } from "@/features/ranking/queries";
import { RANKING_TIME_ZONE_LABEL, timeLeft, weekDates, weekTitle } from "@/features/ranking/week";
import { WEEKLY_BADGE_MIN_UPVOTES } from "@/lib/project-badges";

export const metadata: Metadata = {
  title: "Ranking semanal · Plura",
  description:
    "Os projectos que anunciaram esta semana na Plura, pela ordem dos apoios da comunidade, e as semanas anteriores.",
  alternates: { canonical: "/ranking" },
};

async function Past() {
  const weeks = await closedWeeks();
  return (
    <section>
      <h2 className="font-heading text-lg font-bold tracking-tight">Semanas anteriores</h2>
      {weeks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Ainda não fechou nenhuma semana com anúncios.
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
        <li>
          Entra quem anuncia: um projecto publicado concorre na semana em que faz um anúncio, de
          segunda a domingo, {RANKING_TIME_ZONE_LABEL}. Um por semana.
        </li>
        <li>
          A ordem são os apoios ao anúncio, que partem do zero para todos. Em caso de empate, ganha
          quem anunciou primeiro.
        </li>
        <li>
          Apoiar um anúncio é diferente de votar no projecto: os votos do projecto não contam aqui.
        </li>
        <li>
          No fecho, os dez primeiros ganham um distintivo, desde que tenham pelo menos{" "}
          {WEEKLY_BADGE_MIN_UPVOTES} apoios.
        </li>
        <li>Uma semana fechada não volta a mudar, e os apoios fecham com ela.</li>
      </ul>
    </section>
  );
}

async function Live() {
  await ensureWeeksClosed();
  const { week, announcements } = await weekAnnouncements();
  const context = await supportContext(announcements.map((announcement) => announcement.id));
  return (
    <>
      <header>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Ranking da semana</h1>
        <p className="mt-1 text-muted-foreground">
          {weekTitle(week)}: {weekDates(week)}. Fecha daqui a {timeLeft(week, new Date())},{" "}
          {RANKING_TIME_ZONE_LABEL}.
        </p>
      </header>
      {announcements.length === 0 ? (
        <div className="rounded-xl border border-dashed px-5 py-10 text-center text-muted-foreground">
          <p>Ainda ninguém anunciou esta semana. O primeiro anúncio abre o ranking.</p>
          <p className="mt-2">
            <Link
              href="/projectos/meus"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Anunciar um projecto meu
            </Link>
          </p>
        </div>
      ) : (
        <ol className="flex flex-col">
          {announcements.map((announcement, index) => (
            <li key={announcement.id}>
              <AnnouncementRow announcement={announcement} context={context} rank={index + 1} />
            </li>
          ))}
        </ol>
      )}
      <p>
        <Link href="/anuncios" className="font-medium underline underline-offset-4">
          Ver todos os anúncios
        </Link>
      </p>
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
