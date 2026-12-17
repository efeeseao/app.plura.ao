import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";
import { AdminFallback } from "@/features/admin/ui";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sem permissão · Plura",
  robots: { index: false, follow: false },
};

async function Content() {
  // Only the team may learn that there is something here to be refused.
  await requireStaff();
  return (
    <StatusPage
      code="403"
      title="Não tem permissão para ver esta página"
      actions={
        <Button asChild size="lg" className="h-11">
          <Link href="/admin">Voltar ao resumo</Link>
        </Button>
      }
    >
      Esta parte da administração é só para administradores. Se precisa de acesso, peça-o a um
      administrador da Plura.
    </StatusPage>
  );
}

/** Where a moderator lands on opening a page of the administration that is the administrators' alone. */
export default function Forbidden() {
  return (
    <Suspense fallback={<AdminFallback />}>
      <Content />
    </Suspense>
  );
}
