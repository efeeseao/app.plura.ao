"use client";

import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Field, FormError, SubmitButton } from "@/features/auth/form-parts";
import { useActionForm } from "@/features/auth/use-action-form";
import { addCredit, removeCredit } from "@/features/projects/actions";
import { creditSchema, MAX_CREDITS } from "@/features/projects/schema";

export interface CreditRow {
  id: string;
  name: string;
  image: string | null;
  username: string | null;
  role: string;
  status: string;
  /** True for the owner's own credit. */
  self: boolean;
}

const statusText: Record<string, string> = {
  pending: "À espera de resposta",
  accepted: "Aceite",
  declined: "Recusado",
};

function AddCreditForm({ projectId }: { projectId: string }) {
  const { register, errors, pending, formError, onSubmit } = useActionForm(
    creditSchema,
    (input) => addCredit(projectId, input),
    { username: "", role: "" },
  );
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError>{formError}</FormError>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nome de utilizador"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="@anapaula"
          hint="Deixe vazio para se indicar a si."
          error={errors.username?.message}
          {...register("username")}
        />
        <Field
          label="O que fez"
          placeholder="Design, Fundadora, Programação"
          error={errors.role?.message}
          {...register("role")}
        />
      </div>
      <SubmitButton pending={pending} variant="outline" className="sm:w-auto sm:self-start">
        Adicionar criador
      </SubmitButton>
    </form>
  );
}

interface CreditsEditorProps {
  projectId: string;
  credits: CreditRow[];
}

export function CreditsEditor({ projectId, credits }: CreditsEditorProps) {
  return (
    <div className="flex flex-col gap-5">
      {credits.length > 0 && (
        <ul className="flex flex-col divide-y">
          {credits.map((credit) => (
            <li key={credit.id} className="flex items-center gap-3 py-3 first:pt-0">
              <Avatar name={credit.name} image={credit.image} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {credit.name}
                  {credit.username && (
                    <span className="font-normal text-muted-foreground"> @{credit.username}</span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {credit.role} · {credit.self ? "Você" : (statusText[credit.status] ?? "")}
                </p>
              </div>
              <form action={removeCredit}>
                <input type="hidden" name="creditId" value={credit.id} />
                <Button type="submit" variant="ghost" size="sm">
                  Remover
                  <span className="sr-only"> {credit.name}</span>
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {credits.length < MAX_CREDITS && (
        // A new form after each addition, so the fields come back empty.
        <AddCreditForm key={credits.length} projectId={projectId} />
      )}
    </div>
  );
}
