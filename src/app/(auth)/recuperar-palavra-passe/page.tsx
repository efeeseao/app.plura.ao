import { type Metadata } from "next";

import { Link } from "@/components/link";
import { AuthCard } from "@/features/auth/auth-card";
import { RequestResetForm } from "@/features/auth/request-reset-form";

export const metadata: Metadata = { title: "Recuperar palavra-passe · Plura" };

export default function Page() {
  return (
    <AuthCard
      title="Recuperar a palavra-passe"
      lead="Escreva o email da sua conta. Enviamos-lhe um link para escolher uma nova."
      footer={
        <Link href="/entrar" className="font-medium text-foreground underline underline-offset-4">
          Voltar a entrar
        </Link>
      }
    >
      <RequestResetForm />
    </AuthCard>
  );
}
