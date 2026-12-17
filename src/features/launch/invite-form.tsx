"use client";

import { useId, useRef, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminState } from "@/features/admin/actions";

/** Invites the first creators: the addresses, and whether to write to them. */
export function InviteForm({
  action,
}: {
  action: (state: AdminState, form: FormData) => Promise<AdminState>;
}) {
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  return (
    <form
      ref={form}
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const state = await action({}, data);
          if (state.error) {
            toast.error(state.error);
          } else if (state.done) {
            toast.success(state.done);
            form.current?.reset();
          }
        });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-emails`}>Endereços de email</Label>
        <Textarea
          id={`${id}-emails`}
          name="emails"
          rows={4}
          required
          placeholder={"ana@exemplo.com\nrui@exemplo.com"}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          Um por linha, ou separados por vírgulas. A pessoa tem de criar a conta com o endereço
          convidado.
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="send"
          defaultChecked
          className="mt-0.5 size-4 accent-primary"
        />
        <span>Enviar um email de convite a cada endereço, com a ligação para criar conta.</span>
      </label>
      <div>
        <Button type="submit" pending={pending}>
          Convidar
        </Button>
      </div>
    </form>
  );
}
