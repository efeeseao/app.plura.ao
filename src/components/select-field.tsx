import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ComponentProps, type ReactNode, useId } from "react";

import { Label } from "@/components/ui/label";

interface SelectFieldProps extends ComponentProps<"select"> {
  label: string;
  placeholder: string;
  error?: string;
  children: ReactNode;
}

/** A native select with its label, its own arrow and room for an error. */
export function SelectField({ label, placeholder, error, children, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {/* The browser's own arrow sits against the edge: ours has the same room as the text. */}
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 w-full appearance-none truncate rounded-lg border border-input bg-background pr-10 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
          {...props}
        >
          <option value="">{placeholder}</option>
          {children}
        </select>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-muted-foreground"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
