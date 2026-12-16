"use client";

import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminState } from "@/features/admin/actions";

interface DecisionFormProps {
  action: (state: AdminState, form: FormData) => Promise<AdminState>;
  /** Sent with the form as it is: the target and what was decided. */
  fields: Record<string, string>;
  label: string;
  /** Asks for the reason the person concerned will read. */
  reason?: string;
  /** A word to type before an action that cannot be undone. */
  confirmWord?: string;
  variant?: "default" | "outline" | "destructive";
}

/** One decision of the team: a button, with the reason when one is owed. */
export function DecisionForm({
  action,
  fields,
  label,
  reason,
  confirmWord,
  variant = "outline",
}: DecisionFormProps) {
  const [state, submit, pending] = useActionState(action, {});
  const id = useId();

  return (
    <form action={submit} className="flex flex-col gap-2">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {reason && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-reason`}>{reason}</Label>
          <Textarea
            id={`${id}-reason`}
            name="reason"
            rows={2}
            maxLength={500}
            required
            placeholder="Escreva o motivo. A pessoa visada vai lê-lo."
          />
        </div>
      )}
      {confirmWord && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-confirm`}>Escreva {confirmWord} para confirmar</Label>
          <Input
            id={`${id}-confirm`}
            name="confirm"
            required
            autoComplete="off"
            placeholder={confirmWord}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant={variant} disabled={pending}>
          {pending ? "A registar…" : label}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {state.done}
        </p>
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
