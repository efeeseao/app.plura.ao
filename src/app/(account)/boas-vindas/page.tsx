import { type Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { OnboardingFlow } from "@/features/onboarding/onboarding-flow";
import { countryOptions } from "@/lib/countries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Boas-vindas · Plura",
  robots: { index: false, follow: false },
};

async function Onboarding() {
  const user = await requireUser();
  if (user.onboarded) {
    redirect("/conta");
  }

  return (
    <OnboardingFlow user={{ name: user.name, image: user.image }} countries={countryOptions()} />
  );
}

export default function Page() {
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10 sm:py-16">
      <Logo className="text-3xl" />
      <main className="mt-8 w-full max-w-xl sm:mt-10">
        <Suspense
          fallback={
            <div aria-hidden="true" className="h-96 animate-pulse rounded-2xl bg-muted/60" />
          }
        >
          <Onboarding />
        </Suspense>
      </main>
    </div>
  );
}
