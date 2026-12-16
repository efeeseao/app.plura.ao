"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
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
    <form action={submit} className="flex flex-col gap-3">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {reason && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-reason`}>{reason}</Label>
          <Textarea
            id={`${id}-reason`}
            name="reason"
            rows={3}
            maxLength={500}
            required
            className="bg-card"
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
            className="h-9 max-w-48 bg-card"
            placeholder={confirmWord}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={variant} disabled={pending}>
          {pending ? "A registar…" : label}
        </Button>
        <p role="status" className="flex items-center gap-1 text-sm font-medium">
          {state.done && (
            <>
              <HugeiconsIcon
                icon={Tick02Icon}
                aria-hidden="true"
                className="size-4 text-emerald-600"
              />
              {state.done}
            </>
          )}
        </p>
      </div>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-coral/50 bg-coral/10 px-3 py-2 text-sm font-medium"
        >
          {state.error}
        </p>
      )}
    </form>
  );
}
