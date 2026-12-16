import { Logout01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "A minha conta · Plura",
  robots: { index: false, follow: false },
};

// Temporary page: it proves that a session exists and that a page can require
// one. The profile flow replaces it.

async function Account({ searchParams }: PageProps<"/conta">) {
  const { error } = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    // A failed verification link lands here with `?error=`: carry it to the sign-in page.
    redirect(typeof error === "string" ? `/entrar?error=${encodeURIComponent(error)}` : "/entrar");
  }
  if (!user.onboarded) {
    redirect("/boas-vindas");
  }

  return (
    <>
      <h1 className="font-heading text-2xl font-extrabold tracking-tight">Olá, {user.name}</h1>
      <p className="mt-2 text-muted-foreground">
        Entrou como <span className="font-medium text-foreground">{user.email}</span>.
      </p>
      <form action={signOut} className="mt-6">
        <Button type="submit" variant="outline" size="lg" className="h-11">
          <HugeiconsIcon icon={Logout01Icon} />
          Sair
        </Button>
      </form>
    </>
  );
}

export default function Page(props: PageProps<"/conta">) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-6 py-10">
      <Link
        href="/"
        className="self-start rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Logo interactive className="text-3xl" />
      </Link>
      <main className="mt-10 rounded-2xl border bg-card px-5 py-7 shadow-sm sm:px-8">
        <Suspense
          fallback={
            <div aria-hidden="true" className="h-32 animate-pulse rounded-xl bg-muted/60" />
          }
        >
          <Account {...props} />
        </Suspense>
      </main>
    </div>
  );
}
