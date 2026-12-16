"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { type DefaultValues, type FieldValues, type Path, useForm } from "react-hook-form";
import { type z } from "zod";

import { type FormState } from "@/features/auth/actions";

/**
 * A form checked in the browser with a Zod schema and then sent to a Server
 * Action that checks it again. The action's answer comes back as field
 * errors, a form error, or `done`.
 */
export function useActionForm<Input extends FieldValues, Output>(
  schema: z.ZodType<Output, Input>,
  action: (input: Output) => Promise<FormState>,
  defaultValues: DefaultValues<Input>,
) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues,
    // Check on submit, then as the person corrects each field.
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const [formError, setFormError] = useState<string>();
  const [done, setDone] = useState(false);

  const submit = form.handleSubmit(async (values) => {
    setFormError(undefined);
    const state = await action(values);
    for (const [field, message] of Object.entries(state.fieldErrors ?? {})) {
      form.setError(field as Path<Input>, { message });
    }
    setFormError(state.error);
    setDone(Boolean(state.done));
  });

  return {
    register: form.register,
    control: form.control,
    getValues: form.getValues,
    errors: form.formState.errors,
    pending: form.formState.isSubmitting,
    formError,
    done,
    onSubmit: (event: React.SyntheticEvent) => {
      void submit(event);
    },
  };
}
