import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FormButton } from "@/components/form-button";
import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { withdrawAnnouncement } from "@/features/announcements/actions";
import { AnnounceForm } from "@/features/announcements/announce-form";
import { KindBadge } from "@/features/announcements/announcement-row";
import { ownAnnouncements } from "@/features/announcements/queries";
import {
  announcementStatusLabel,
  announceRefusal,
  supportsLabel,
} from "@/features/announcements/rules";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { RANKING_TIME_ZONE_LABEL, weekFromKey, weekOf, weekTitle } from "@/features/ranking/week";
import { db } from "@/lib/db";
import { pageNumber } from "@/lib/pagination";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Anunciar · Plura",
  robots: { index: false, follow: false },
};

const dateTime = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

async function Announce({ params, searchParams }: PageProps<"/publicar/[id]/anunciar">) {
  const user = await requireOnboardedUser();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const project = await db().project.findFirst({
    where: { id, ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true, availability: true },
  });
  if (!project) {
    notFound();
  }
  const week = weekOf(new Date());
  const [history, standing] = await Promise.all([
    ownAnnouncements(project.id, pageNumber(search)),
    db().announcement.findMany({
      where: { projectId: project.id, OR: [{ status: "in-review" }, { weekKey: week.key }] },
      select: { status: true, weekKey: true, kind: true },
    }),
  ]);
  const announcements = history.items;
  // What stops any announcement now, whatever its kind.
  const blocked = announceRefusal(project, "presentation", standing, week.key);

  return (
    <>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos/meus" className="underline underline-offset-4">
            Os meus projectos
          </Link>{" "}
          · {project.name}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight">Anunciar</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          Um anúncio diz à comunidade que há algo de novo e põe o projecto no ranking da semana em
          que fica público. Cada projecto pode anunciar uma vez por semana, de segunda a domingo,{" "}
          {RANKING_TIME_ZONE_LABEL}.
        </p>
      </div>

      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h2 className="font-heading text-xl font-bold tracking-tight">Novo anúncio</h2>
        <div className="mt-4">
          {blocked ? (
            <p className="rounded-lg border bg-background px-4 py-3 text-sm">{blocked}</p>
          ) : (
            <AnnounceForm projectId={project.id} />
          )}
        </div>
      </section>

      {announcements.length > 0 && (
        <section>
          <h2 className="font-heading text-xl font-bold tracking-tight">Anúncios deste projecto</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {announcements.map((announcement) => {
              const ranked = announcement.weekKey ? weekFromKey(announcement.weekKey) : null;
              return (
                <li key={announcement.id} className="rounded-xl border bg-card p-4">
                  <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <KindBadge kind={announcement.kind} />
                    <span className="font-medium text-foreground">
                      {announcementStatusLabel(announcement.status)}
                    </span>
                    <span>
                      {dateTime.format(announcement.publishedAt ?? announcement.submittedAt)}
                    </span>
                  </p>
                  <h3 className="mt-1.5 font-heading font-semibold break-words">
                    {announcement.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-pretty break-words whitespace-pre-line text-muted-foreground">
                    {announcement.body}
                  </p>
                  {announcement.status === "published" && ranked && (
                    <p className="mt-2 text-sm">
                      {supportsLabel(announcement.supportCount)} ·{" "}
                      <Link
                        href={ranked.key === week.key ? "/ranking" : `/ranking/${ranked.key}`}
                        className="font-medium underline underline-offset-4"
                      >
                        {weekTitle(ranked)}
                      </Link>
                    </p>
                  )}
                  {announcement.reviewNote && (
                    <p className="mt-2 rounded-lg border border-coral/60 bg-coral/10 px-3 py-2 text-sm">
                      <span className="font-semibold">Nota da equipa:</span>{" "}
                      {announcement.reviewNote}
                    </p>
                  )}
                  {(announcement.status === "in-review" || announcement.status === "rejected") && (
                    <form action={withdrawAnnouncement} className="mt-3">
                      <input type="hidden" name="id" value={announcement.id} />
                      <FormButton variant="outline" size="sm">
                        {announcement.status === "in-review" ? "Cancelar o envio" : "Apagar"}
                        <span className="sr-only"> de {announcement.title}</span>
                      </FormButton>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
          <ListPagination
            path={`/publicar/${project.id}/anunciar`}
            params={search}
            pagination={history}
          />
        </section>
      )}
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/publicar/[id]/anunciar">) {
  return (
    <ProjectShell narrow>
      <Suspense fallback={<ProjectFallback />}>
        <Announce params={params} searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
