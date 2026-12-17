"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { NameBadge } from "@/components/badge/name-badge";
import { Button } from "@/components/ui/button";
import { chooseBadge } from "@/features/profile/actions";
import { badgeCatalog, type BadgeKey, NO_BADGE } from "@/lib/badges";

interface BadgeChoiceFormProps {
  name: string;
  /** The badges the person holds, the highest first. */
  held: BadgeKey[];
  /** What is beside the name now. */
  shown: BadgeKey | null;
}

/** Which of the person's badges goes beside their name, or none. */
export function BadgeChoiceForm({ name, held, shown }: BadgeChoiceFormProps) {
  const [choice, setChoice] = useState<BadgeKey | typeof NO_BADGE>(shown ?? NO_BADGE);
  const [pending, startTransition] = useTransition();
  const options: { value: BadgeKey | typeof NO_BADGE; label: string; detail: string }[] = [
    ...held.map((key) => ({
      value: key,
      label: badgeCatalog[key].name,
      detail: badgeCatalog[key].material,
    })),
    { value: NO_BADGE, label: "Nenhum", detail: "O nome aparece sem distintivo." },
  ];
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const state = await chooseBadge(choice);
          if (state.error) {
            toast.error(state.error);
          } else {
            toast.success("Distintivo guardado.");
          }
        });
      }}
    >
      <fieldset className="flex flex-col gap-2.5">
        <legend className="sr-only">Distintivo junto ao nome</legend>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-3 rounded-xl border bg-background px-4 py-3 has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="badge"
              value={option.value}
              checked={choice === option.value}
              className="size-4 accent-primary outline-none"
              onChange={() => {
                setChoice(option.value);
              }}
            />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{option.label}</span>
              <span className="block text-sm text-muted-foreground">{option.detail}</span>
            </span>
            {option.value !== NO_BADGE && <NameBadge badgeKey={option.value} className="size-4" />}
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-muted-foreground" data-badge-preview={choice}>
        Como fica:{" "}
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          {name}
          <NameBadge badgeKey={choice === NO_BADGE ? null : choice} />
        </span>
      </p>
      <div>
        <Button type="submit" pending={pending}>
          Guardar
        </Button>
      </div>
    </form>
  );
}
