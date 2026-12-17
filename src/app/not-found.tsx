import type { Metadata } from "next";

import { Link } from "@/components/link";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";
import { ProjectShell } from "@/features/projects/page-shell";

export const metadata: Metadata = { title: "Página não encontrada · Plura" };

export default function NotFound() {
  return (
    <ProjectShell narrow>
      <StatusPage
        code="404"
        title="Esta página não existe"
        actions={
          <>
            <Button asChild size="lg" className="h-11">
              <Link href="/">Ir para o início</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11">
              <Link href="/projectos">Explorar projectos</Link>
            </Button>
          </>
        }
      >
        O endereço pode estar errado, ou a página foi retirada. Verifique o endereço ou procure o
        que queria a partir do início.
      </StatusPage>
    </ProjectShell>
  );
}
