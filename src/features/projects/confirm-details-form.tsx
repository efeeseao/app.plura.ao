"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { confirmProjectDetails } from "@/features/projects/actions";

export function ConfirmDetailsForm({ projectId }: { projectId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <section
      id="confirmar-dados"
      className="scroll-mt-8 space-y-3 rounded-xl border bg-card p-4"
      aria-labelledby="confirmar-dados-titulo"
    >
      <h2 id="confirmar-dados-titulo" className="font-heading text-lg font-semibold text-balance">
        O projecto continua actualizado?
      </h2>
      <p className="text-sm text-pretty text-muted-foreground">
        Reveja a descrição e os dados públicos. Se continuam correctos, confirme aqui.
      </p>
      <form
        action={() => {
          setError(undefined);
          startTransition(async () => {
            const result = await confirmProjectDetails(projectId);
            if (result.error) {
              setError(result.error);
            } else {
              toast.success("Dados do projecto confirmados.");
            }
          });
        }}
      >
        <Button type="submit" variant="outline" pending={pending}>
          Confirmar dados do projecto
        </Button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
