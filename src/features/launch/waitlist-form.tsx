"use client";

import { useActionState } from "react";

import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { Field } from "@/features/auth/form-parts";
import { joinWaitlist, type WaitlistState } from "@/features/launch/actions";

const initial: WaitlistState = {};

/** Leaves an email to be told when the site opens. */
export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, initial);
  if (state.done) {
    return (
      <p role="status" data-waitlist="done" className="rounded-xl border bg-card px-4 py-3">
        <span className="font-semibold">Fica na lista.</span> Avisamos por email no dia em que a
        Plura abrir, e não usamos o seu endereço para mais nada.
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3 text-left" noValidate>
      <Field
        label="O seu email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nome@exemplo.com"
        hint="Só para avisar da abertura. Um único email."
        error={state.error}
        required
      />
      <div>
        <Button type="submit" pending={pending}>
          Avisem-me quando abrir
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        O que fazemos com o seu email está na{" "}
        <Link href="/privacidade" className="underline underline-offset-4 hover:text-foreground">
          política de privacidade
        </Link>
        .
      </p>
    </form>
  );
}
