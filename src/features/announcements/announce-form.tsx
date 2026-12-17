"use client";

import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitAnnouncement } from "@/features/announcements/actions";
import { announcementKinds, BODY_MAX, TITLE_MAX } from "@/features/announcements/rules";
import { cn } from "@/lib/utils";

/** The form an owner fills in to announce something about their project. */
export function AnnounceForm({ projectId }: { projectId: string }) {
  const id = useId();
  const [kind, setKind] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [outcome, setOutcome] = useState<"pending" | "published">();
  const [pending, startTransition] = useTransition();

  if (outcome) {
    return (
      <p role="status" className="rounded-lg border border-lime bg-lime/15 px-4 py-3 font-medium">
        {outcome === "published"
          ? "Anúncio publicado. Já está no ranking desta semana."
          : "Anúncio enviado. A equipa da Plura revê-o e entra no ranking da semana em que for aprovado."}
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        setErrors({});
        startTransition(async () => {
          const state = await submitAnnouncement({ projectId, kind, title, body });
          setErrors(state.fieldErrors ?? {});
          setError(state.error);
          setOutcome(state.outcome);
        });
      }}
    >
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Tipo de anúncio</legend>
        {announcementKinds.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border bg-background px-3 py-2.5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              kind === option.value && "border-foreground/50",
            )}
          >
            <input
              type="radio"
              name={`${id}-kind`}
              value={option.value}
              checked={kind === option.value}
              className="mt-1 accent-[var(--color-navy)] outline-none"
              onChange={() => {
                setKind(option.value);
              }}
            />
            <span>
              <span className="block text-sm font-medium">{option.label}</span>
              <span className="block text-sm text-pretty text-muted-foreground">{option.hint}</span>
            </span>
          </label>
        ))}
        {errors.kind && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {errors.kind}
          </p>
        )}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-title`}>Título</Label>
        <Input
          id={`${id}-title`}
          value={title}
          maxLength={TITLE_MAX}
          placeholder="Já entregamos em Benguela"
          aria-invalid={errors.title ? true : undefined}
          onChange={(event) => {
            setTitle(event.currentTarget.value);
          }}
        />
        {errors.title && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {errors.title}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-body`}>O que há de novo</Label>
        <Textarea
          id={`${id}-body`}
          rows={5}
          value={body}
          maxLength={BODY_MAX}
          placeholder="Conte o que mudou e para quem. Escreva como falaria com um cliente."
          aria-invalid={errors.body ? true : undefined}
          onChange={(event) => {
            setBody(event.currentTarget.value);
          }}
        />
        <p className="text-xs text-muted-foreground tabular-nums">
          {body.length} de {BODY_MAX} caracteres
        </p>
        {errors.body && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {errors.body}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" size="lg" className="h-11" disabled={pending}>
          Enviar anúncio
        </Button>
      </div>
    </form>
  );
}
