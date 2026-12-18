import { Suspense } from "react";

import { ProjectVotes } from "@/features/admin/project-votes";
import { AdminFallback } from "@/features/admin/ui";
import { VotesDialog } from "@/features/admin/votes-dialog";

export default function Page({ params, searchParams }: PageProps<"/admin/projectos/[id]/votos">) {
  return (
    <VotesDialog>
      <Suspense fallback={<AdminFallback />}>
        <ProjectVotes params={params} searchParams={searchParams} intercepted />
      </Suspense>
    </VotesDialog>
  );
}
