import { type Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { CommentCount } from "@/features/comments/comment-count";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { listFavorites } from "@/features/favorites/queries";
import { favoritesHref, favoriteSorts, parseFavoriteParams } from "@/features/favorites/rules";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ProjectCard } from "@/features/projects/project-card";
import { emptyRating } from "@/features/ratings/rules";
import { projectRatings } from "@/features/ratings/store";
import { voteContext } from "@/features/votes/queries";
import { VoteControl } from "@/features/votes/vote-control";
import { pageNumber } from "@/lib/pagination";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Favoritos · Plura",
  robots: { index: false, follow: false },
};

const savedOn = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

function Choice({ href, active, children }: { href: string; active: boolean; children: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border bg-background px-3 py-1 text-sm font-medium outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "border-foreground bg-foreground text-background",
      )}
    >
      {children}
    </Link>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/favoritos">, "searchParams">) {
  const user = await requireUser();
  const search = await searchParams;
  const params = parseFavoriteParams(search);
  const result = await listFavorites(user.id, params, pageNumber(search));
  const { items: shown, categories, available, unavailable } = result;
  const ids = shown.map((project) => project.id);
  const [{ votes, ownProjects }, ratings] = await Promise.all([
    voteContext(ids),
    projectRatings(ids),
  ]);

  return (
    <>
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Favoritos</h1>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">
          Os projectos que guardou para voltar a eles. Só você vê esta lista, e é avisado quando um
          deles publica um anúncio.
        </p>
      </div>

      {available === 0 ? (
        <div className="rounded-2xl border border-dashed px-5 py-12 text-center">
          <p className="font-heading text-lg font-semibold">Ainda não guardou nenhum projecto</p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            Use o botão Guardar na página de um projecto, ou o marcador ao lado dos votos nas
            listas.
          </p>
          <p className="mt-4">
            <Link href="/projectos" className="font-medium underline underline-offset-4">
              Explorar projectos
            </Link>
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span id="ordem" className="text-sm text-muted-foreground">
                Ordenar por
              </span>
              <ul aria-labelledby="ordem" className="flex flex-wrap gap-2">
                {favoriteSorts.map((sort) => (
                  <li key={sort.value}>
                    <Choice
                      href={favoritesHref({ ...params, sort: sort.value })}
                      active={params.sort === sort.value}
                    >
                      {sort.label}
                    </Choice>
                  </li>
                ))}
              </ul>
            </div>
            {categories.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span id="categoria" className="text-sm text-muted-foreground">
                  Categoria
                </span>
                <ul aria-labelledby="categoria" className="flex flex-wrap gap-2">
                  <li>
                    <Choice
                      href={favoritesHref({ ...params, category: undefined })}
                      active={!params.category}
                    >
                      {`Todas (${available})`}
                    </Choice>
                  </li>
                  {categories.map((category) => (
                    <li key={category.key}>
                      <Choice
                        href={favoritesHref({ ...params, category: category.key })}
                        active={params.category === category.key}
                      >
                        {`${category.name} (${category.count})`}
                      </Choice>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-xl border bg-background px-4 py-3 text-sm">
              Não tem favoritos nesta categoria.{" "}
              <Link href={favoritesHref({ sort: params.sort })} className="font-medium underline">
                Ver todos
              </Link>
            </p>
          ) : (
            <ul className="flex flex-col gap-4" data-favorites>
              {shown.map((project) => (
                <li key={project.id}>
                  <ProjectCard
                    project={project}
                    rating={ratings.get(project.id) ?? emptyRating}
                    href={project.slug ? `/projectos/${project.slug}` : undefined}
                    vote={
                      <>
                        <CommentCount slug={project.slug} count={project.commentCount} />
                        <VoteControl
                          projectId={project.id}
                          projectName={project.name}
                          score={project.upvotes}
                          vote={votes.get(project.id) ?? 0}
                          own={ownProjects.has(project.id)}
                        />
                      </>
                    }
                  >
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <FavoriteButton
                        variant="button"
                        projectId={project.id}
                        projectName={project.name}
                        saved
                      />
                      <span className="text-sm text-muted-foreground">
                        Guardado em {savedOn.format(project.savedAt)}
                      </span>
                    </div>
                  </ProjectCard>
                </li>
              ))}
            </ul>
          )}
          <ListPagination path="/favoritos" params={search} pagination={result} />
        </>
      )}

      {unavailable > 0 && (
        <p className="text-sm text-muted-foreground" data-unavailable>
          {unavailable === 1
            ? "1 projecto que guardou já não está público. Volta a aparecer aqui se for publicado outra vez."
            : `${unavailable} projectos que guardou já não estão públicos. Voltam a aparecer aqui se forem publicados outra vez.`}
        </p>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/favoritos">) {
  return (
    <ProjectShell narrow>
      <Suspense fallback={<ProjectFallback />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
