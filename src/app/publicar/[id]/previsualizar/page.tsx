import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { ProjectView } from "@/features/projects/project-view";
import { getOwnProject } from "@/features/projects/queries";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Pré-visualização · Plura",
  robots: { index: false, follow: false },
};

async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireOnboardedUser();
  const { id } = await params;
  const project = await getOwnProject(id, user.id);
  if (!project) {
    notFound();
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3">
        <p className="text-sm">
          <span className="font-semibold">Pré-visualização.</span> Só você vê esta página.
        </p>
        <Button asChild variant="outline">
          <Link href={`/publicar/${project.id}`}>Voltar à edição</Link>
        </Button>
      </div>
      <ProjectView project={project} />
    </>
  );
}

export default function Page({ params }: PageProps<"/publicar/[id]/previsualizar">) {
  return (
    <ProjectShell narrow>
      <Suspense fallback={<ProjectFallback />}>
        <Preview params={params} />
      </Suspense>
    </ProjectShell>
  );
}
