import { Suspense } from "react";

import { Link } from "@/components/link";
import { ProjectVotes } from "@/features/admin/project-votes";
import { AdminFallback, AdminHeading } from "@/features/admin/ui";

export default function Page({ params, searchParams }: PageProps<"/admin/projectos/[id]/votos">) {
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/admin/projectos" className="underline underline-offset-4">
          Voltar aos projectos
        </Link>
      </p>
      <AdminHeading title="Votos do projecto">
        Um voto suspeito é invalidado, nunca apagado: deixa de contar e pode ser reposto se a equipa
        se enganou.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <ProjectVotes params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
