"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { AdminState } from "@/features/admin/actions";
import { Field } from "@/features/auth/form-parts";

/** The dates of a feature: used to approve a request and to feature a project directly. */
export function PeriodForm({
  action,
  fields,
  label,
  today,
  days,
  withProject = false,
}: {
  action: (state: AdminState, form: FormData) => Promise<AdminState>;
  fields?: Record<string, string>;
  label: string;
  today: string;
  days: number;
  /** Asks which project, by the last part of its address. */
  withProject?: boolean;
}) {
  const [state, setState] = useState<AdminState>({});
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          setState(await action({}, data));
        });
      }}
    >
      {Object.entries(fields ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="grid gap-3 sm:grid-cols-3">
        {withProject && (
          <Field
            label="Projecto"
            name="slug"
            placeholder="o-meu-projecto"
            hint="A última parte do endereço da página."
            required
          />
        )}
        <Field label="Primeiro dia" name="startsOn" type="date" defaultValue={today} required />
        <Field
          label="Dias"
          name="days"
          type="number"
          min={1}
          max={365}
          defaultValue={days}
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          {state.done}
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {label}
        </Button>
      </div>
    </form>
  );
}
