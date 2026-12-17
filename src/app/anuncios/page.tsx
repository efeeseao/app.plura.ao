import { type Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AnnouncementRow } from "@/features/announcements/announcement-row";
import { recentAnnouncements, supportContext } from "@/features/announcements/queries";
import { announcementKinds } from "@/features/announcements/rules";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";

export const metadata: Metadata = {
  title: "Anúncios · Plura",
  description:
    "O que os projectos da Plura anunciaram: apresentações, primeiras versões e actualizações importantes.",
  alternates: { canonical: "/anuncios" },
};

async function Feed() {
  const announcements = await recentAnnouncements();
  const context = await supportContext(announcements.map((announcement) => announcement.id));
  return (
    <>
      <header>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Anúncios</h1>
        <p className="mt-1 text-muted-foreground">
          O que os projectos têm de novo, do mais recente para o mais antigo.
        </p>
      </header>
      {announcements.length === 0 ? (
        <p className="rounded-xl border border-dashed px-5 py-10 text-center text-muted-foreground">
          Ainda não há anúncios.
        </p>
      ) : (
        <ul className="flex flex-col">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <AnnouncementRow announcement={announcement} context={context} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function About() {
  return (
    <>
      <section>
        <h2 className="font-heading text-lg font-bold tracking-tight">O que é um anúncio</h2>
        <p className="mt-2 text-sm text-pretty text-muted-foreground">
          Publicar um projecto dá-lhe uma página permanente. Anunciar é à parte: é dizer à
          comunidade que há algo de novo, e é o que põe o projecto no ranking da semana.
        </p>
        <dl className="mt-3 flex flex-col gap-2.5 text-sm">
          {announcementKinds.map((kind) => (
            <div key={kind.value}>
              <dt className="font-semibold">{kind.label}</dt>
              <dd className="text-pretty text-muted-foreground">{kind.hint}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h2 className="font-heading text-lg font-bold tracking-tight">Tem um projecto?</h2>
        <p className="mt-2 text-sm text-pretty text-muted-foreground">
          Cada projecto publicado pode fazer um anúncio por semana.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/projectos/meus" className="font-medium underline underline-offset-4">
            Anunciar um projecto meu
          </Link>
        </p>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <ProjectShell>
      <Columns asideLabel="Sobre os anúncios" aside={<About />}>
        <Suspense fallback={<ProjectFallback />}>
          <Feed />
        </Suspense>
      </Columns>
    </ProjectShell>
  );
}
