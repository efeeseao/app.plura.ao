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
      className="relative z-10 inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border bg-background px-2.5 text-muted-foreground outline-none hover:border-foreground/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <HugeiconsIcon icon={Comment01Icon} className="size-4" aria-hidden="true" />
      <span className="text-sm font-semibold text-foreground tabular-nums">{count}</span>
      <span className="sr-only">{count === 1 ? t("comentário") : t("comentários")}</span>
    </Link>
  );
}
