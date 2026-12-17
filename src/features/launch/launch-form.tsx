"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { AdminState } from "@/features/admin/actions";
import { Field } from "@/features/auth/form-parts";

/** The day and hour the site opens to everyone, in Luanda time. */
export function LaunchForm({
  action,
  current,
  earliest,
}: {
  action: (state: AdminState, form: FormData) => Promise<AdminState>;
  /** The date already set, as a date and time field takes it. */
  current?: string;
  earliest: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-wrap items-end gap-3"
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
      <Field
        label="Abre a (hora de Luanda)"
        name="launchAt"
        type="datetime-local"
        defaultValue={current}
        min={earliest}
        required
      />
      <Button type="submit" pending={pending}>
        {current ? "Mudar a data" : "Marcar a abertura"}
      </Button>
    </form>
  );
}
