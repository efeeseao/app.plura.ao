"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

/**
 * The button of a form that goes straight to a Server Action: it shows that
 * the action is running, like every other button of the site. With several
 * buttons in one form, only the one that was pressed shows it.
 */
export function FormButton({ name, value, ...props }: ComponentProps<typeof Button>) {
  const status = useFormStatus();
  const mine = name === undefined || status.data?.get(name) === value;
  return (
    <Button type="submit" name={name} value={value} pending={status.pending && mine} {...props} />
  );
}
