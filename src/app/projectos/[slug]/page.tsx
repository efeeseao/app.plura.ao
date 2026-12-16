import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { CopyLinkButton } from "@/features/profile/copy-link-button";
import { statusLabel } from "@/features/projects/options";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ProjectView } from "@/features/projects/project-view";
import { getProjectBySlug, getPublishedSummary } from "@/features/projects/queries";
import { looksLikeSlug } from "@/features/projects/slug";
import { getCurrentUser } from "@/lib/session";

export async function generateMetadata({
  params,
}: PageProps<"/projectos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  // Only published projects have a title to show the world.
  const project = looksLikeSlug(slug) ? await getPublishedSummary(slug) : null;
  if (!project) {
    return { title: "Projecto · Plura", robots: { index: false, follow: false } };
  }
  const cover = project.images[0]?.url;
  return {
    title: `${project.name} · Plura`,
    description: project.tagline,
    alternates: { canonical: `/projectos/${slug}` },
    openGraph: {
      title: project.name,
      description: project.tagline,
      ...(cover && { images: [cover] }),
    },
  };
}

async function Project({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!looksLikeSlug(slug)) {
    notFound();
  }
  const viewer = await getCurrentUser();
  const project = await getProjectBySlug(slug, viewer?.id ?? null);
  if (!project) {
    notFound();
  }
  const isOwner = project.ownerId === viewer?.id;

  return (
    <>
      {project.status !== "published" && (
        <p className="rounded-xl border bg-background px-4 py-3 text-sm">
          <span className="font-semibold">{statusLabel(project.status)}.</span> Só você vê esta
          página enquanto o projecto não estiver publicado.
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {isOwner && (
          <Button asChild>
            <Link href={`/publicar/${project.id}`}>Editar projecto</Link>
          </Button>
        )}
        <CopyLinkButton />
      </div>
      <ProjectView project={project} />
    </>
  );
}

export default function Page({ params }: PageProps<"/projectos/[slug]">) {
  return (
    <ProjectShell>
      <Suspense fallback={<ProjectFallback />}>
        <Project params={params} />
      </Suspense>
    </ProjectShell>
  );
}
