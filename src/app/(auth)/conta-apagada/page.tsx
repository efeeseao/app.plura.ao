import { type Metadata } from "next";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/auth-card";

export const metadata: Metadata = { title: "Conta apagada · Plura" };

export default function Page() {
  return (
    <AuthCard
      title="A sua conta foi apagada"
      lead="O seu perfil e os seus dados já não estão na Plura. Obrigado por ter feito parte."
    >
      <Button asChild size="lg" className="h-11">
        <Link href="/">Ir para o início</Link>
      </Button>
    </AuthCard>
  );
}
