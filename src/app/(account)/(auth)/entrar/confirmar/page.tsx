import { Link } from "@/components/link";
import { AuthCard } from "@/features/auth/auth-card";
import { MfaCodeForm } from "@/features/auth/mfa-form";

export const metadata = { title: "Confirmar acesso · Plura" };

export default function Page() {
  return (
    <AuthCard
      title="Confirmar acesso"
      lead="Introduza o código da aplicação autenticadora para continuar."
      footer={
        <Link href="/entrar" className="underline underline-offset-4">
          Voltar a entrar
        </Link>
      }
    >
      <MfaCodeForm signingIn />
    </AuthCard>
  );
}
