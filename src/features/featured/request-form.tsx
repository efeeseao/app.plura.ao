"use client";

import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type FeatureRequestState, requestFeature } from "@/features/featured/actions";
import { featureDurations, NOTE_MAX } from "@/features/featured/rules";
import { cn } from "@/lib/utils";

/** The owner's request to have a project featured. */
export function FeatureRequestForm({ projectId }: { projectId: string }) {
  const id = useId();
  const [days, setDays] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<FeatureRequestState>({});
  const [pending, startTransition] = useTransition();

  if (state.done) {
    return (
      <p role="status" className="rounded-lg border border-lime bg-lime/15 px-4 py-3 font-medium">
        Pedido enviado. A equipa da Plura entra em contacto para combinar os detalhes.
      </p>
    );
  }
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          setState(await requestFeature({ projectId, days, note }));
        });
      }}
    >
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Durante quanto tempo</legend>
        <div className="flex flex-wrap gap-2">
          {featureDurations.map((option) => (
            <label
              key={option.days}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                days === String(option.days) && "border-foreground/50",
              )}
            >
              <input
                type="radio"
                name={`${id}-days`}
                value={option.days}
                checked={days === String(option.days)}
                className="accent-[var(--color-navy)] outline-none"
                onChange={() => {
                  setDays(String(option.days));
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
        {state.errors?.days && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {state.errors.days}
          </p>
        )}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-note`}>Nota para a equipa</Label>
        <Textarea
          id={`${id}-note`}
          rows={3}
          value={note}
          maxLength={NOTE_MAX}
          placeholder="Opcional. Por exemplo, a data em que queria começar ou um contacto."
          aria-invalid={state.errors?.note ? true : undefined}
          onChange={(event) => {
            setNote(event.currentTarget.value);
          }}
        />
        {state.errors?.note && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {state.errors.note}
          </p>
        )}
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      <div>
        <Button type="submit" size="lg" className="h-11" disabled={pending}>
          Pedir destaque
        </Button>
      </div>
    </form>
  );
}
