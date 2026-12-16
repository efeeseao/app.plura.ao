import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Form from "next/form";

/** The search box in the header: it opens the explore page with what was typed. */
export function HeaderSearch({ className }: { className?: string }) {
  return (
    <Form action="/projectos" role="search" className={className}>
      <label className="relative block">
        <span className="sr-only">Pesquisar projectos</span>
        <HugeiconsIcon
          icon={Search01Icon}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          name="q"
          maxLength={80}
          placeholder="Pesquisar projectos"
          className="h-10 w-full rounded-full border border-transparent bg-muted pr-4 pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
    </Form>
  );
}
