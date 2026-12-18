import { Link } from "@/components/link";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function ProfileNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8">
      <StatusPage
        code="404"
        title="Este perfil não existe"
        className="rounded-2xl border bg-card px-5 sm:px-8"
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
        O endereço pode estar errado, ou a pessoa mudou de nome de utilizador.
      </StatusPage>
    </main>
  );
}
