import { type Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { AuthCard, AuthCardFallback } from "@/features/auth/auth-card";
import { ProviderButtons } from "@/features/auth/provider-buttons";
import { SignUpForm } from "@/features/auth/sign-up-form";
import { isBeforeLaunch } from "@/features/launch/rules";
import { launchDate } from "@/features/launch/settings";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Criar conta · Plura" };

const linkClass = "font-medium text-foreground underline underline-offset-4";

async function SignUp() {
  if (await getCurrentUser()) {
    redirect("/conta");
  }

  const beforeLaunch = isBeforeLaunch(await launchDate(), new Date());
  return (
    <>
      {beforeLaunch && (
        <p data-invite-only className="rounded-xl border bg-background px-4 py-3 text-sm">
          <span className="font-semibold">A Plura ainda não abriu.</span> Até à abertura, só quem
          recebeu convite da equipa pode criar conta, com o endereço de email convidado.
        </p>
      )}
      <ProviderButtons />
      <SignUpForm />
    </>
  );
}

export default function Page() {
  return (
    <AuthCard
      title="Criar conta"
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
