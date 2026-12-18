"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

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
  const [pending, startTransition] = useTransition();
  const id = useId();
  const [error, setError] = useState<string>();

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setError(undefined);
        startTransition(async () => {
          const state = await action({}, data);
          if (state.error) {
            setError(state.error);
          } else if (state.done) {
            toast.success(state.done);
          }
        });
      }}
    >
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
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" variant={variant} pending={pending}>
          {label}
        </Button>
      </div>
    </form>
  );
}
