import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthCard, AuthCardFallback } from "@/features/auth/auth-card";
import { ProviderButtons } from "@/features/auth/provider-buttons";
import { SignUpForm } from "@/features/auth/sign-up-form";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Criar conta · Plura" };

const linkClass = "font-medium text-foreground underline underline-offset-4";

async function SignUp() {
  if (await getCurrentUser()) {
    redirect("/conta");
  }

  return (
    <>
      <ProviderButtons />
      <SignUpForm />
    </>
  );
}

export default function Page() {
  return (
    <AuthCard
      title="Criar conta"
      lead="Para publicar projectos, apoiar os dos outros e comentar."
      footer={
        <>
          Já tem conta?{" "}
          <Link href="/entrar" className={linkClass}>
            Entrar
          </Link>
        </>
      }
    >
      <Suspense fallback={<AuthCardFallback />}>
        <SignUp />
      </Suspense>
    </AuthCard>
  );
}
