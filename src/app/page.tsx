import { Alert02Icon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";

// Temporary page: it only proves that each piece of the foundation works.
// The first real flow replaces it.

const SWATCHES = [
  { name: "Midnight Blue", hex: "#17243A", className: "bg-navy" },
  { name: "Soft Ivory", hex: "#F4F1EA", className: "bg-ivory" },
  { name: "Electric Lime", hex: "#B9E769", className: "bg-lime" },
  { name: "Coral", hex: "#FF795F", className: "bg-coral" },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1>
          <Logo className="text-5xl" />
        </h1>
        <p className="text-muted-foreground">
          Fundação do projecto. Ainda sem ecrãs de produto.{" "}
          <Link href="/brand" className="font-medium text-foreground underline underline-offset-4">
            Ver o manual da marca
          </Link>{" "}
          ·{" "}
          <Link href="/entrar" className="font-medium text-foreground underline underline-offset-4">
            Entrar
          </Link>
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Cores</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SWATCHES.map((swatch) => (
            <li key={swatch.hex} className="flex flex-col gap-2">
              <div className={`h-16 rounded-lg border ${swatch.className}`} />
              <div className="text-sm">
                <p className="font-medium">{swatch.name}</p>
                <p className="text-muted-foreground">{swatch.hex}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Tipografia</h2>
        <p className="font-heading text-2xl font-semibold">Manrope para títulos</p>
        <p>Inter para o texto e a interface.</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Componentes</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Principal</Button>
          <Button variant="outline">Contorno</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Discreto</Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Base de dados</h2>
        <Suspense fallback={<p className="text-muted-foreground">A verificar a ligação…</p>}>
          <DatabaseStatus />
        </Suspense>
      </section>
    </main>
  );
}

async function DatabaseStatus() {
  await connection();

  if (!process.env.DATABASE_URL) {
    return (
      <Status ok={false}>
        Por configurar. Coloque a ligação do Neon em <code>.env</code> (ver{" "}
        <code>.env.example</code>).
      </Status>
    );
  }

  const connected = await canReachDatabase();
  return connected ? (
    <Status ok>Ligada ao PostgreSQL através do Prisma.</Status>
  ) : (
    <Status ok={false}>Não foi possível ligar. Confirme o valor de DATABASE_URL.</Status>
  );
}

async function canReachDatabase() {
  try {
    await db().$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error("Database check failed", error);
    return false;
  }
}

function Status({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2">
      <HugeiconsIcon
        icon={ok ? CheckmarkCircle02Icon : Alert02Icon}
        className={`mt-0.5 size-5 shrink-0 ${ok ? "text-foreground" : "text-destructive"}`}
        aria-hidden
      />
      <span>{children}</span>
    </p>
  );
}
