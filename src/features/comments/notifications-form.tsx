"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { updateNotifications } from "@/features/comments/actions";

interface NotificationsFormProps {
  defaults: { comments: boolean; replies: boolean };
}

/** Which emails about comments the person wants. */
export function NotificationsForm({ defaults }: NotificationsFormProps) {
  const [values, setValues] = useState(defaults);
  const [pending, startTransition] = useTransition();

  const options = [
    { name: "comments" as const, label: "Quando alguém comenta um projecto meu" },
    { name: "replies" as const, label: "Quando alguém responde a um comentário meu" },
  ];
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await updateNotifications(values);
          if (result.ok) {
            toast.success("Preferências de email guardadas.");
          } else {
            toast.error(result.error);
          }
        });
      }}
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Emails sobre comentários</legend>
        {options.map((option) => (
          <label key={option.name} className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={values[option.name]}
              className="size-5 accent-primary"
              onChange={(event) => {
                setValues({ ...values, [option.name]: event.currentTarget.checked });
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <div>
        <Button type="submit" pending={pending}>
          Guardar
        </Button>
      </div>
    </form>
  );
}
