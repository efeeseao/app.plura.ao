import { type Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { buttonVariants } from "@/components/ui/button";
import { AuthCard, AuthCardFallback } from "@/features/auth/auth-card";
import { Notice } from "@/features/auth/notice";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Nova palavra-passe · Plura" };

async function Reset({ searchParams }: PageProps<"/repor-palavra-passe">) {
  const { token, error } = await searchParams;

  // Better Auth sends people here with `?error=` when the link is used up or expired.
  if (typeof token !== "string" || error) {
    return (
      <Notice title="Este link já não é válido">
        <span className="block">Os links duram 1 hora e só servem uma vez. Peça um novo.</span>
        <Link
          href="/recuperar-palavra-passe"
          className={cn(buttonVariants({ size: "lg" }), "mt-4 h-11 w-full")}
        >
          Pedir novo link
        </Link>
      </Notice>
    );
  }

  return <ResetPasswordForm token={token} />;
}

export default function Page(props: PageProps<"/repor-palavra-passe">) {
  return (
    <AuthCard title="Escolher nova palavra-passe">
      <Suspense fallback={<AuthCardFallback />}>
        <Reset {...props} />
      </Suspense>
    </AuthCard>
  );
}
