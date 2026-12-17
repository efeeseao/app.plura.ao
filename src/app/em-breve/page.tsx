import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { Countdown } from "@/features/launch/countdown";
import { isBeforeLaunch, luandaLabel } from "@/features/launch/rules";
import { launchDate } from "@/features/launch/settings";
import { WaitlistForm } from "@/features/launch/waitlist-form";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "A Plura abre em breve",
  description:
    "A Plura é a plataforma para publicar e descobrir produtos digitais feitos em Angola e pela diáspora. Deixe o seu email para ser avisado da abertura.",
  path: "/em-breve",
});

/** The date and its countdown. Once the site is open there is nothing to wait for here. */
async function Opening() {
  const launch = await launchDate();
  if (!isBeforeLaunch(launch, new Date()) || !launch) {
    redirect("/");
  }
  const label = luandaLabel(launch);
  return (
    <>
      <p className="mt-3 text-pretty text-muted-foreground">
        Abrimos a <time dateTime={launch.toISOString()}>{label}</time>, hora de Luanda.
      </p>
      <div className="mt-6">
        <Countdown until={launch.toISOString()} label={label} />
      </div>
    </>
  );
}

/** What everyone but the team sees until the site opens. */
export default function ComingSoon() {
  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-6">
      <div className="self-center">
        <Logo className="text-2xl" />
      </div>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-10 text-center">
        <h1 className="font-heading text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
          A Plura abre em breve
        </h1>
        <p className="mt-3 text-lg text-pretty text-muted-foreground">
          O lugar para publicar e descobrir produtos digitais feitos em Angola e pela diáspora.
        </p>
        <Suspense
          fallback={
            <div aria-hidden="true" className="mt-6 h-28 animate-pulse rounded-2xl bg-muted/60" />
          }
        >
          <Opening />
        </Suspense>
        <section aria-labelledby="lista" className="mt-8 rounded-2xl border bg-card p-5 sm:p-6">
          <h2 id="lista" className="font-heading text-lg font-bold tracking-tight">
            Quer ser avisado?
          </h2>
          <div className="mt-3">
            <WaitlistForm />
          </div>
        </section>
      </main>
      <p className="text-center text-sm text-muted-foreground">
        É da equipa ou recebeu convite?{" "}
        <Link href="/entrar" className="underline underline-offset-4 hover:text-foreground">
          Entrar
        </Link>{" "}
        ou{" "}
        <Link href="/registar" className="underline underline-offset-4 hover:text-foreground">
          criar conta
        </Link>
      </p>
    </div>
  );
}
