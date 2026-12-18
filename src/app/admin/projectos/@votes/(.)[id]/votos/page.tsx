import { Suspense } from "react";

import { ProjectVotes } from "@/features/admin/project-votes";
import { AdminFallback } from "@/features/admin/ui";
import { VotesDialog } from "@/features/admin/votes-dialog";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <VotesDialog>
      <Suspense fallback={<AdminFallback />}>
        <ProjectVotes params={params} intercepted />
      </Suspense>
    </VotesDialog>
  );
}
