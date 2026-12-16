"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { updateNotifications } from "@/features/comments/actions";
import { Saved } from "@/features/profile/saved";

interface NotificationsFormProps {
  defaults: { comments: boolean; replies: boolean };
}

/** Which emails about comments the person wants. */
export function NotificationsForm({ defaults }: NotificationsFormProps) {
  const [values, setValues] = useState(defaults);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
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
        setError(undefined);
        startTransition(async () => {
          const result = await updateNotifications(values);
          setSaved(result.ok);
          if (!result.ok) {
            setError(result.error);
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
              className="size-5 accent-navy"
              onChange={(event) => {
                setSaved(false);
                setValues({ ...values, [option.name]: event.currentTarget.checked });
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          Guardar
        </Button>
        <Saved when={saved}>Preferências de email guardadas.</Saved>
      </div>
    </form>
  );
}
