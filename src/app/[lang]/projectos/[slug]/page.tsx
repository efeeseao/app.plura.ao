import {
  ArrowUp02Icon,
  ChartBarLineIcon,
  Megaphone01Icon,
  PencilEdit02Icon,
  StarIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Avatar } from "@/components/avatar";
import { JsonLd } from "@/components/json-ld";
import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { Button } from "@/components/ui/button";
import { AnnouncementRow } from "@/features/announcements/announcement-row";
import { announcementsOf, supportContext } from "@/features/announcements/queries";
import { CommentPermalink } from "@/features/comments/comment-permalink";
import { Comments } from "@/features/comments/comments";
import { listComments } from "@/features/comments/queries";
import { FavoriteButton } from "@/features/favorites/favorite-button";
import { savedAmong } from "@/features/favorites/queries";
import { FeaturedNote } from "@/features/featured/display";
import { formatLocale } from "@/features/i18n/locale";
import { publicLocale, translations } from "@/features/i18n/server";
import { MetricsBeacon } from "@/features/metrics/beacon";
import { CopyLinkButton } from "@/features/profile/copy-link-button";
import { statusLabel } from "@/features/projects/options";
import { Columns, ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ProjectList } from "@/features/projects/project-list";
import { ProjectView } from "@/features/projects/project-view";
import {
  getProjectBySlug,
  getPublishedSummary,
  relatedProjects,
} from "@/features/projects/queries";
import { looksLikeSlug } from "@/features/projects/slug";
import { CardSlot } from "@/features/promotions/display";
import { Achievements } from "@/features/ranking/achievements";
import { badgesOf } from "@/features/ranking/queries";
import { RatingComments } from "@/features/ratings/rating-comments";
import { RatingPanel } from "@/features/ratings/rating-panel";
import { ReportButton } from "@/features/reports/report-button";
import { supportersOf, voteContext } from "@/features/votes/queries";
import { VoteControl } from "@/features/votes/vote-control";
import { pageNumber, slicePage } from "@/lib/pagination";
import { hiddenFromSearch, pageMeta } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";
import { projectGraph } from "@/lib/structured-data";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/projectos/[slug]">): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);

  const { slug } = await params;
  // Only published projects have a title to show the world.
  const project = looksLikeSlug(slug) ? await getPublishedSummary(slug) : null;
  if (!project) {
    return { title: t("Projecto · Plura"), ...hiddenFromSearch };
  }
  return pageMeta({
    locale,
    title: project.name,
    description: project.tagline,
    path: `/projectos/${slug}`,
    // Its own cover when it has one, the drawn card otherwise.
    image: project.images[0]?.url ?? `/og/projecto/${slug}`,
    type: "article",
  });
}

/** What the project is, for search engines and assistants. Published projects only. */
async function ProjectData({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = looksLikeSlug(slug) ? await getPublishedSummary(slug) : null;
  if (!project?.slug) {
    return null;
  }
  const username = project.owner.hiddenAt ? undefined : project.owner.profile?.username;
  return (
    <JsonLd
      data={projectGraph({
        ...project,
        slug: project.slug,
        cover: project.images[0]?.url ?? null,
        owner: username ? { name: project.owner.name, username } : null,
      })}
    />
  );
}

async function Project({ params, searchParams }: PageProps<"/[lang]/projectos/[slug]">) {
  const locale = await publicLocale();
  const t = translations(locale);

  const { slug } = await params;
  if (!looksLikeSlug(slug)) {
    notFound();
  }
  const { comentario, ...search } = await searchParams;
  const targetComment = typeof comentario === "string" ? comentario : undefined;
  const viewer = await getCurrentUser();
  const isStaff = viewer !== null && viewer.role !== "user";
  const project = await getProjectBySlug(slug, viewer?.id ?? null, isStaff);
  if (!project) {
    notFound();
  }
  const isOwner = project.ownerId === viewer?.id;
  const published = project.status === "published";
  const creatorIds = [
    project.ownerId,
    ...project.credits.filter((credit) => credit.status === "accepted").map((c) => c.userId),
  ];
  const isCreator = viewer !== null && creatorIds.includes(viewer.id);
  // Asked for together: each is a trip to the database, and none waits on another.
  const [related, supporters, context, awards, savedIds, announcements, comments] = published
    ? await Promise.all([
        relatedProjects(project),
        supportersOf(project.id, pageNumber(search, "pagina-apoiantes")),
        voteContext([project.id]),
        badgesOf(project, pageNumber(search, "pagina-conquistas")),
        savedAmong([project.id]),
        announcementsOf(project.id, pageNumber(search, "pagina-anuncios")),
        listComments(
          project.id,
          viewer?.id ?? null,
          creatorIds,
          pageNumber(search, "pagina-comentarios"),
          targetComment,
          locale,
        ),
      ])
    : [
        [],
        slicePage([], 1),
        null,
        slicePage([], 1),
        new Set<string>(),
        slicePage([], 1),
        slicePage([], 1),
      ];
  const saved = savedIds.has(project.id);
  const supports = await supportContext(announcements.items.map((announcement) => announcement.id));

  return (
    <Columns
      asideFirst
      asideLabel={t("Votos e avaliações")}
      aside={
        <>
          {published && (
            <section aria-labelledby="apoio-titulo" className="rounded-2xl border bg-card p-4">
              <h2
                id="apoio-titulo"
                className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-lime/35">
                  <HugeiconsIcon icon={ArrowUp02Icon} className="size-4.5" aria-hidden />
                </span>
                {t("Apoiar este projecto")}
              </h2>
              <p className="mt-2.5 text-sm text-pretty text-muted-foreground">
                {isCreator
                  ? t("Veja quantas pessoas apoiam o seu projecto.")
                  : t("Apoie o projecto. Pode retirar o apoio a qualquer momento.")}
              </p>
              <VoteControl
                layout="bar"
                className="mt-3 items-stretch"
                projectId={project.id}
                projectName={project.name}
                score={project.upvotes}
                vote={context?.votes.get(project.id) ?? 0}
                own={isCreator}
              />
            </section>
          )}
          <section aria-labelledby="accoes-projecto" className="rounded-2xl border bg-card p-4">
            <h2 id="accoes-projecto" className="font-heading text-lg font-bold tracking-tight">
              {t(isOwner ? "Gerir projecto" : "Acções do projecto")}
            </h2>
            {isOwner && (
              <Button asChild className="mt-3 min-h-10 w-full justify-start">
                <Link href={`/publicar/${project.id}`}>
                  <HugeiconsIcon icon={PencilEdit02Icon} aria-hidden />
                  {t("Editar projecto")}
                </Link>
              </Button>
            )}
            {isOwner && published && (
              <div className="mt-2.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2">
                <Button asChild variant="outline" className="col-span-2 min-h-10 justify-start">
                  <Link href={`/publicar/${project.id}/anunciar`}>
                    <HugeiconsIcon icon={Megaphone01Icon} aria-hidden />
                    {t("Anunciar")}
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-auto min-h-10 min-w-0 justify-start py-2 text-left whitespace-normal"
                >
                  <Link href={`/publicar/${project.id}/metricas`}>
                    <HugeiconsIcon icon={ChartBarLineIcon} aria-hidden />
                    {t("Métricas")}
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-auto min-h-10 min-w-0 justify-start py-2 text-left whitespace-normal"
                >
                  <Link href={`/publicar/${project.id}/destacar`}>
                    <HugeiconsIcon icon={StarIcon} aria-hidden />
                    {t("Destacar")}
                  </Link>
                </Button>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2 [&>[data-slot=button]]:min-h-10 [&>[data-slot=button]]:flex-1">
              {published && !isOwner && (
                <FavoriteButton
                  variant="button"
                  projectId={project.id}
                  projectName={project.name}
                  saved={saved}
                />
              )}
              <CopyLinkButton />
            </div>
            {published && !isCreator && (
              <div className="mt-3 border-t pt-2 [&>[data-slot=button]]:text-muted-foreground">
                <ReportButton
                  targetType="project"
                  targetId={project.id}
                  signedIn={viewer?.onboarded === true}
                  signInHref={viewer ? "/boas-vindas" : "/entrar"}
                />
              </div>
            )}
          </section>
          {published && (
            <RatingPanel projectId={project.id} creatorIds={creatorIds} viewer={viewer} />
          )}
          {supporters.total > 0 && (
            <section
              id="apoiantes"
              aria-labelledby="apoiantes-titulo"
              className="scroll-mt-6 rounded-2xl border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="apoiantes-titulo"
                  className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <HugeiconsIcon icon={UserGroupIcon} className="size-4.5" aria-hidden />
                  </span>
                  {t("Quem apoia")}
                </h2>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                  {supporters.total.toLocaleString(formatLocale(locale))}
                </span>
              </div>
              <ul className="-mx-2 mt-2">
                {supporters.items.map((person) => (
                  <li key={person.username}>
                    <Link
                      href={`/@${person.username}`}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <Avatar name={person.name} image={person.image} className="size-8 text-sm" />
                      <span className="truncate font-medium">{person.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {project.upvotes > supporters.total && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("e mais ")}
                  {project.upvotes - supporters.total}
                </p>
              )}
              <ListPagination
                path={`/projectos/${slug}`}
                params={search}
                pagination={supporters}
                pageKey="pagina-apoiantes"
                label={t("Páginas de apoiantes")}
                anchor="apoiantes"
              />
            </section>
          )}
          {published && (
            <Suspense fallback={null}>
              <FeaturedNote projectId={project.id} />
            </Suspense>
          )}
          {published && (
            <Suspense fallback={null}>
              <CardSlot />
            </Suspense>
          )}
        </>
      }
    >
      {!published && (
        <p className="rounded-xl border bg-background px-4 py-3 text-sm">
          <span className="font-semibold">{t(statusLabel(project.status))}.</span>{" "}
          {isOwner
            ? t("Só você vê esta página enquanto o projecto não estiver publicado.")
            : t("Está a ver esta página como membro da equipa: o público não a vê.")}
        </p>
      )}
      <ProjectView
        locale={locale}
        project={project}
        feedbackHref={published ? "#dar-feedback" : undefined}
      />
      {published && !isCreator && !isStaff && <MetricsBeacon projectId={project.id} />}
      {published && <Achievements awards={awards} path={`/projectos/${slug}`} params={search} />}
      {isOwner && (
        <Suspense
          fallback={
            <p role="status" className="text-sm text-muted-foreground">
              {t("A carregar os comentários das avaliações…")}
            </p>
          }
        >
          <RatingComments
            projectId={project.id}
            ownerId={viewer.id}
            path={`/projectos/${slug}`}
            params={search}
          />
        </Suspense>
      )}
      {announcements.total > 0 && (
        <section
          id="anuncios"
          aria-labelledby="anuncios-titulo"
          className="scroll-mt-24 rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7"
        >
          <h2 id="anuncios-titulo" className="font-heading text-xl font-bold tracking-tight">
            {t("Anúncios")}
          </h2>
          <ul className="mt-1 divide-y">
            {announcements.items.map((announcement) => (
              <li key={announcement.id}>
                <AnnouncementRow announcement={announcement} context={supports} onProjectPage />
              </li>
            ))}
          </ul>
          <ListPagination
            path={`/projectos/${slug}`}
            params={search}
            pagination={announcements}
            pageKey="pagina-anuncios"
            label={t("Páginas de anúncios do projecto")}
            anchor="anuncios"
          />
        </section>
      )}
      {published && (
        <section
          id="comentarios"
          aria-labelledby="comentarios-titulo"
          className="scroll-mt-24 rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7"
        >
          <h2 id="comentarios-titulo" className="font-heading text-xl font-bold tracking-tight">
            {t("Comentários")}
            {project.commentCount > 0 && ` (${project.commentCount})`}
          </h2>
          <div id="dar-feedback" className="mt-4 scroll-mt-24" tabIndex={-1}>
            <Comments
              projectId={project.id}
              comments={comments.items}
              signedIn={viewer?.onboarded === true}
              signInHref={viewer ? "/boas-vindas" : "/entrar"}
            />
          </div>
          <CommentPermalink target={targetComment} />
          <ListPagination
            path={`/projectos/${slug}`}
            params={search}
            pagination={comments}
            pageKey="pagina-comentarios"
            label={t("Páginas de comentários do projecto")}
            anchor="comentarios"
          />
        </section>
      )}
      {related.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            {t("Projectos relacionados")}
          </h2>
          <ProjectList projects={related} />
        </section>
      )}
    </Columns>
  );
}

export default function Page({ params, searchParams }: PageProps<"/[lang]/projectos/[slug]">) {
  return (
    <ProjectShell>
      <Suspense fallback={null}>
        <ProjectData params={params} />
      </Suspense>
      <Suspense fallback={<ProjectFallback />}>
        <Project params={params} searchParams={searchParams} />
      </Suspense>
    </ProjectShell>
  );
}
