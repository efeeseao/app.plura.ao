import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ConfirmDetailsForm } from "@/features/projects/confirm-details-form";
import { projectNeedsReview } from "@/features/projects/freshness";
import { linkFields } from "@/features/projects/links";
import { statusLabel } from "@/features/projects/options";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ProjectEditor } from "@/features/projects/project-editor";
import { getOwnProject, toValues } from "@/features/projects/queries";
import { similarProjects } from "@/features/projects/similar";
import { getRevision } from "@/features/revisions/queries";
import { countryOptions } from "@/lib/countries";
import { projectUploadsEnabled } from "@/lib/env";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Publicar projecto · Plura",
  robots: { index: false, follow: false },
};

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireOnboardedUser();
  const { id } = await params;
  const project = await getOwnProject(id, user.id);
  if (!project) {
    notFound();
  }
  // On a published project the form shows what the owner proposes, not only what is public.
  const revision = project.status === "published" ? await getRevision(project.id) : null;

  const shown = { ...project, ...revision?.changes };
  const similar = await similarProjects(
    project,
    linkFields.map((field) => shown[field]),
    "owner",
  );

  return (
    <>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projectos/meus" className="underline underline-offset-4">
            Os meus projectos
          </Link>{" "}
          · {statusLabel(project.status)}
        </p>
        <h1 className="mt-1 font-heading text-3xl font-extrabold tracking-tight break-words">
          {project.name || "Novo projecto"}
        </h1>
        {project.reviewNote && (
          <p className="mt-3 rounded-lg border border-coral/60 bg-coral/10 px-3 py-2.5 text-sm">
            <span className="font-semibold">Nota da equipa:</span> {project.reviewNote}
          </p>
        )}
      </div>
      {projectNeedsReview(project, new Date()) && <ConfirmDetailsForm projectId={project.id} />}
      <ProjectEditor
        projectId={project.id}
        status={project.status}
        defaults={toValues({ ...project, ...revision?.changes })}
        proposal={revision && { status: revision.status, note: revision.note }}
        logoUrl={project.logoUrl}
        images={project.images.map((image) => ({ id: image.id, url: image.url }))}
        credits={project.credits.map((credit) => ({
          id: credit.id,
          name: credit.user.name,
          image: credit.user.image,
          username: credit.user.profile?.username ?? null,
          role: credit.role,
          status: credit.status,
          self: credit.userId === user.id,
        }))}
        countries={countryOptions()}
        similar={similar}
        uploadsEnabled={projectUploadsEnabled()}
      />
    </>
  );
}

export default function Page({ params }: PageProps<"/publicar/[id]">) {
  return (
    <ProjectShell narrow>
      <Suspense fallback={<ProjectFallback />}>
        <Editor params={params} />
      </Suspense>
    </ProjectShell>
  );
}
