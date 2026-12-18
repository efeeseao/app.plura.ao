import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Form from "next/form";

import { localizedHref } from "@/features/i18n/locale";
import { publicLocale, translations } from "@/features/i18n/server";

/** The search box in the header: it opens the explore page with what was typed. */
export async function HeaderSearch({ className }: { className?: string }) {
  const locale = await publicLocale();
  const t = translations(locale);

  return (
    <Form action={localizedHref("/projectos", locale)} role="search" className={className}>
      <label className="relative block">
        <span className="sr-only">{t("Pesquisar projectos")}</span>
        <HugeiconsIcon
          icon={Search01Icon}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          name="q"
          maxLength={80}
          placeholder={t("Pesquisar projectos")}
          className="h-10 w-full rounded-full border border-transparent bg-muted pr-4 pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
    </Form>
  );
}
