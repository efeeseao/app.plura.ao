import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Metadata } from "next";
import { Suspense } from "react";

import { FlashToast } from "@/components/flash-toast";
import { FormButton } from "@/components/form-button";
import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { Loading, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { weekSummaries } from "@/features/metrics/queries";
import { countLabel } from "@/features/metrics/rules";
import {
  answerCredit,
  cancelSubmission,
  createProject,
  deleteProject,
  withdrawProject,
} from "@/features/projects/actions";
import { StatusBadge } from "@/features/projects/badges";
import { canSubmit } from "@/features/projects/options";
import { ProjectShell } from "@/features/projects/page-shell";
import { ProjectCard } from "@/features/projects/project-card";
import {
  listOwnProjects,
  listPendingCredits,
  type ProjectCardData,
} from "@/features/projects/queries";
import { MAX_DRAFTS } from "@/features/projects/schema";
import { emptyRating, type RatingSummary } from "@/features/ratings/rules";
import { projectRatings } from "@/features/ratings/store";
import { pageNumber } from "@/lib/pagination";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Os meus projectos · Plura",
  robots: { index: false, follow: false },
};

const cardGrid = "grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3 @4xl:grid-cols-4 [&>li]:min-w-0";

const notices: Record<string, string> = {
  enviado:
    "Enviado para revisão. A equipa da Plura vê o projecto antes de ficar público; a resposta aparece aqui.",
  publicado: "O projecto está publicado.",
  rascunhos: `Tem demasiados rascunhos por acabar (o máximo é ${MAX_DRAFTS}). Conclua ou apague um para começar outro.`,
};

/** What each status means for the owner, in a sentence. */
const statusHelp: Record<string, string> = {
  draft: "Só você o vê. Complete-o e envie para revisão.",
  "in-review": "À espera da revisão da equipa. Não pode ser editado enquanto espera.",
  "changes-requested": "A equipa pediu alterações. Corrija e envie outra vez.",
  rejected: "Não foi aceite. Pode corrigir e enviar outra vez.",
  withdrawn: "Retirado da Plura. Pode enviá-lo outra vez para revisão.",
  published: "Está público.",
  hidden:
    "A equipa ocultou este projecto: o público deixou de o ver. O motivo está na nota abaixo.",
};

function Action({
  action,
  projectId,
  children,
}: {
  action: (form: FormData) => Promise<void>;
  projectId: string;
  children: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="projectId" value={projectId} />
      <FormButton variant="ghost" size="sm">
        {children}
      </FormButton>
    </form>
  );
}

/** Where the changes proposed to a published project stand. */
const revisionHelp: Record<string, string> = {
  draft: "Tem alterações por enviar para revisão.",
  pending: "As alterações que propôs estão em revisão.",
  rejected: "A equipa devolveu as alterações que propôs. Abra o projecto para ver porquê.",
};

interface WeekNumbers {
  visits: number;
  clicks: number;
}

function OwnProject({
  project,
  week,
  rating,
}: {
  project: ProjectCardData;
  week?: WeekNumbers;
  rating?: RatingSummary;
}) {
  const name = project.name || "Projecto sem nome";
  const published = project.status === "published";
  return (
    <ProjectCard
      project={project}
      rating={project.status === "published" ? (rating ?? emptyRating) : undefined}
      href={published && project.slug ? `/projectos/${project.slug}` : `/publicar/${project.id}`}
      aside={<StatusBadge status={project.status} size="sm" />}
    >
      <p className="mt-2 text-sm">{statusHelp[project.status]}</p>
      {published && (
        <p className="mt-2 text-sm text-muted-foreground">
          Votos: {project.upvotes} a favor, {project.downvotes} contra (saldo {project.score}).
        </p>
      )}
      {published && week && (
        <p className="mt-1 text-sm text-muted-foreground" data-metrics>
          Últimos 7 dias: {countLabel(week.visits, "visita", "visitas")} e{" "}
          {countLabel(week.clicks, "clique", "cliques")} nas ligações.
        </p>
      )}
      {published && project.revision && (
        <p className="mt-2 text-sm font-medium" data-revision={project.revision.status}>
          {revisionHelp[project.revision.status] ?? ""}
        </p>
      )}
      {project.reviewNote && (
        <p className="mt-2 rounded-lg border border-coral/60 bg-coral/10 px-3 py-2 text-sm">
          <span className="font-semibold">Nota da equipa:</span> {project.reviewNote}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1">
        {project.status !== "in-review" && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/publicar/${project.id}`}>
              Editar<span className="sr-only"> {name}</span>
            </Link>
          </Button>
        )}
        {published && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/publicar/${project.id}/anunciar`}>
              Anunciar<span className="sr-only"> {name}</span>
            </Link>
          </Button>
        )}
        {published && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/publicar/${project.id}/metricas`}>
              Métricas<span className="sr-only"> de {name}</span>
            </Link>
          </Button>
        )}
        {published && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/publicar/${project.id}/destacar`}>
              Destacar<span className="sr-only"> {name}</span>
            </Link>
          </Button>
        )}
        <Button asChild variant="ghost" size="sm">
          <Link
            href={
              published && project.slug
                ? `/projectos/${project.slug}`
                : `/publicar/${project.id}/previsualizar`
            }
          >
            {published ? "Ver página" : "Pré-visualizar"}
            <span className="sr-only"> de {name}</span>
          </Link>
        </Button>
        {project.status === "in-review" && (
          <Action action={cancelSubmission} projectId={project.id}>
            Cancelar envio
          </Action>
        )}
        {published && (
          <Action action={withdrawProject} projectId={project.id}>
            Retirar da Plura
          </Action>
        )}
        {canSubmit(project.status) && (
          <Action action={deleteProject} projectId={project.id}>
            Apagar
          </Action>
        )}
      </div>
    </ProjectCard>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/projectos/meus">, "searchParams">) {
  const user = await requireOnboardedUser();
  const { aviso, ...params } = await searchParams;
  const [own, credits] = await Promise.all([
    listOwnProjects(user.id, pageNumber(params)),
    listPendingCredits(user.id, pageNumber(params, "pagina-convites")),
  ]);
  const projects = own.items;
  const invites = credits.items;
  const notice = typeof aviso === "string" ? notices[aviso] : undefined;
  const publicIds = projects
    .filter((project) => project.status === "published")
    .map((project) => project.id);
  const [weeks, ratings] = await Promise.all([weekSummaries(publicIds), projectRatings(publicIds)]);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Os meus projectos</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <ListPagination
            path="/projectos/meus"
            params={params}
            pagination={own}
            label="Páginas dos meus projectos"
            className="mt-0"
          />
          <form action={createProject}>
            <FormButton size="lg" className="h-11">
              <HugeiconsIcon icon={Add01Icon} />
              Publicar projecto
            </FormButton>
          </form>
        </div>
      </header>

      {notice && <FlashToast message={notice} tone={aviso === "rascunhos" ? "error" : "success"} />}

      {invites.length > 0 && (
        <section id="convites" className="rounded-2xl border bg-card px-5 py-5 sm:px-6">
          <h2 className="font-heading text-lg font-semibold">Convites de crédito</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Alguém indicou-o como criador de um projecto. O crédito só fica público se aceitar.
          </p>
          <ul className="mt-3 flex flex-col divide-y">
            {invites.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center gap-3 py-3 last:pb-0">
                <p className="min-w-0 flex-1">
                  <span className="font-medium">{invite.project.name || "Projecto sem nome"}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {invite.role} · indicado por {invite.project.owner.name}
                  </span>
                </p>
                <form action={answerCredit} className="flex gap-2">
                  <input type="hidden" name="creditId" value={invite.id} />
                  <FormButton name="answer" value="accepted" size="sm">
                    Aceitar
                  </FormButton>
                  <FormButton name="answer" value="declined" variant="outline" size="sm">
                    Recusar
                  </FormButton>
                </form>
              </li>
            ))}
          </ul>
          <ListPagination
            path="/projectos/meus"
            params={params}
            pagination={credits}
            pageKey="pagina-convites"
            label="Páginas de convites de crédito"
            anchor="convites"
          />
        </section>
      )}

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed px-5 py-12 text-center">
          <p className="font-heading text-lg font-semibold">Ainda não tem projectos</p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            Publicar cria a página permanente do projecto na Plura. Pode começar com pouco: o
            rascunho guarda-se sozinho e só você o vê.
          </p>
        </div>
      ) : (
        <div className="@container">
          <ul className={cardGrid}>
            {projects.map((project) => (
              <li key={project.id}>
                <OwnProject
                  project={project}
                  week={weeks.get(project.id)}
                  rating={ratings.get(project.id)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function OwnProjectsFallback() {
  return (
    <Loading className="@container flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-11 w-40" />
      </div>
      <div className={cardGrid}>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <div className="flex items-center gap-2">
              <Skeleton className="size-10 shrink-0 rounded-xl" />
              <Skeleton className="h-5 w-3/5" />
            </div>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    </Loading>
  );
}

export default function Page({ searchParams }: PageProps<"/projectos/meus">) {
  return (
    <ProjectShell>
      <Suspense fallback={<OwnProjectsFallback />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
