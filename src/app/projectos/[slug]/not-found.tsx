import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ProjectNotFound() {
  return (
    <div className="rounded-2xl border bg-card px-5 py-10 text-center shadow-sm sm:px-8">
      <h1 className="font-heading text-2xl font-extrabold tracking-tight">
        Este projecto não existe
      </h1>
      <p className="mt-2 text-muted-foreground">
        O endereço pode estar errado, ou o projecto ainda não foi publicado.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Ir para o início</Link>
      </Button>
    </div>
  );
}
