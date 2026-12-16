import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

/** Says that a form was saved. Always in the page, so it is announced when it fills in. */
export function Saved({ when, children }: { when: boolean; children: string }) {
  return (
    <p role="status" className="flex items-center gap-1.5 text-sm font-medium empty:hidden">
      {when && (
        <>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4.5" />
          {children}
        </>
      )}
    </p>
  );
}
