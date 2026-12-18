"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { AdminState } from "@/features/admin/actions";
import { Field } from "@/features/auth/form-parts";
import { cn } from "@/lib/utils";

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
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="@container flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const state = await action({}, data);
          if (state.error) {
            toast.error(state.error);
          } else if (state.done) {
            toast.success(state.done);
          }
        });
      }}
    >
      {Object.entries(fields ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className={cn("grid gap-3", withProject ? "@lg:grid-cols-3" : "@xs:grid-cols-2")}>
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
      <div>
        <Button type="submit" pending={pending}>
          {label}
        </Button>
      </div>
    </form>
  );
}
