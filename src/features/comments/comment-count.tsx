import { Comment01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Link } from "@/components/link";
import { getTranslations } from "@/features/i18n/server";

/** How many comments a project has, beside its votes in a list. It leads to the conversation. */
export async function CommentCount({ slug, count }: { slug: string | null; count: number }) {
  const t = await getTranslations();

  if (!slug) {
    return null;
  }
  return (
    <Link
      href={`/projectos/${slug}#comentarios`}
      title={t("Comentários")}
      className="relative z-10 flex h-[5.125rem] w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border bg-background text-muted-foreground outline-none hover:border-foreground/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <HugeiconsIcon icon={Comment01Icon} className="size-5" aria-hidden="true" />
      <span className="font-heading text-sm leading-5 font-extrabold text-foreground tabular-nums">
        {count}
      </span>
      <span className="sr-only">{count === 1 ? t("comentário") : t("comentários")}</span>
    </Link>
  );
}
