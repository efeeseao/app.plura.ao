import { type Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { AuthCard, AuthCardFallback } from "@/features/auth/auth-card";
import { callbackErrorMessage } from "@/features/auth/errors";
import { FormError } from "@/features/auth/form-parts";
import { ProviderButtons } from "@/features/auth/provider-buttons";
import { SignInForm } from "@/features/auth/sign-in-form";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Entrar · Plura" };

const linkClass = "font-medium text-foreground underline underline-offset-4";

async function SignIn({ searchParams }: PageProps<"/entrar">) {
  const { error } = await searchParams;
  if (await getCurrentUser()) {
    redirect("/conta");
  }

  return (
    <>
      {typeof error === "string" && <FormError>{callbackErrorMessage(error)}</FormError>}
      <ProviderButtons />
      <SignInForm />
    </>
  );
}

export default function Page(props: PageProps<"/entrar">) {
  return (
    <AuthCard
      title="Entrar na Plura"
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link href="/registar" className={linkClass}>
            Criar conta
          </Link>
        </>
      }
    >
      <Suspense fallback={<AuthCardFallback />}>
        <SignIn {...props} />
      </Suspense>
    </AuthCard>
  );
}
