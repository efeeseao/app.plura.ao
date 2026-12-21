import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { io } from "next/cache";

import { Link } from "@/components/link";
import { RemoteImage } from "@/components/remote-image";
import { getTranslations } from "@/features/i18n/server";
import { Carousel } from "@/features/promotions/carousel";
import {
  categorySponsors,
  platformSponsors,
  type PromotionView,
  runningPromotions,
  type SponsorView,
} from "@/features/promotions/queries";
import { pickOne, sponsoredLabel } from "@/features/promotions/rules";
import { cn } from "@/lib/utils";

/** Paid links say so to search engines, and never get access to this window. */
export const SPONSORED_REL = "sponsored noopener noreferrer";

/** The small word that says a space is paid for, and by whom. */
export async function SponsoredTag({
  promotion,
  className,
}: {
  promotion: Pick<PromotionView, "sponsored" | "advertiser">;
  className?: string;
}) {
  const t = await getTranslations();
  const label = sponsoredLabel(promotion, t);
  if (!label) {
    return null;
  }
  return (
    <span
      className={cn(
        "text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase",
        className,
      )}
    >
      {label}
    </span>
  );
}

/** The line above every page: one notice or sponsored message at a time. */
export async function BannerSlot() {
  const t = await getTranslations();

  await io();
  const promotion = (await runningPromotions("banner", new Date()))[0];
  if (!promotion) {
    return null;
  }
  return (
    <aside
      aria-label={promotion.sponsored ? t("Publicidade") : t("Aviso da Plura")}
      data-promotion="banner"
      data-promo-id={promotion.id}
      className="border-b bg-navy text-ivory dark:border-border"
    >
      <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-0.5 px-4 py-2 text-center text-sm sm:px-6">
        <SponsoredTag promotion={promotion} className="text-ivory/70" />
        <a
          href={promotion.url}
          target="_blank"
          rel={SPONSORED_REL}
          className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ivory/60"
        >
          {promotion.title}
          {promotion.cta && <span className="underline"> {promotion.cta}</span>}
          <span className="sr-only">{t(" (abre noutro separador)")}</span>
        </a>
      </p>
    </aside>
  );
}

/** The slides at the top of the home page. */
export async function CarouselSlot() {
  const t = await getTranslations();
  await io();
  const slides = await runningPromotions("carousel", new Date());
  const withImage = slides.flatMap((slide) =>
    slide.imageUrl ? [{ ...slide, imageUrl: slide.imageUrl, label: sponsoredLabel(slide, t) }] : [],
  );
  return withImage.length > 0 ? <Carousel slides={withImage} /> : null;
}

/** One promotion as a card, in the shape of the project cards around it. */
export async function PromotionCard({
  promotion,
  compact = false,
}: {
  promotion: PromotionView;
  /** In a side column: the image goes above the text. */
  compact?: boolean;
}) {
  const t = await getTranslations();

  return (
    <article
      data-promotion="card"
      data-promo-id={promotion.id}
      className={cn(
        "relative flex gap-4 rounded-2xl border border-dashed bg-card p-4 sm:p-5",
        compact && "flex-col gap-3",
      )}
    >
      {promotion.imageUrl && (
        <RemoteImage
          src={promotion.imageUrl}
          alt=""
          width={compact ? 640 : 64}
          height={compact ? 360 : 64}
          sizes={compact ? "(min-width: 1024px) 300px, 100vw" : undefined}
          className={cn(
            "shrink-0 rounded-xl border bg-slate-500 object-contain p-1",
            compact ? "aspect-[16/9] w-full" : "size-16",
          )}
        />
      )}
      <div className="min-w-0 flex-1">
        <SponsoredTag promotion={promotion} className="block" />
        <h3 className="font-heading text-lg font-bold tracking-tight break-words">
          <a
            href={promotion.url}
            target="_blank"
            rel={SPONSORED_REL}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {promotion.title}
            <span className="sr-only">{t(" (abre noutro separador)")}</span>
          </a>
        </h3>
        {promotion.text && (
          <p className="mt-0.5 text-pretty break-words text-muted-foreground">{promotion.text}</p>
        )}
        {promotion.cta && (
          <p className="mt-2 flex items-center gap-1 text-sm font-medium" aria-hidden="true">
            {promotion.cta}
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
          </p>
        )}
      </div>
    </article>
  );
}

/** One of the cards on air, a different one from visit to visit. */
export async function pickCard(): Promise<PromotionView | undefined> {
  await io();
  return pickOne(await runningPromotions("card", new Date()), Math.random());
}

/** A card for a side column, when there is one on air. */
export async function CardSlot() {
  const t = await getTranslations();

  const promotion = await pickCard();
  return promotion ? (
    <aside aria-label={promotion.sponsored ? t("Publicidade") : t("Aviso da Plura")}>
      <PromotionCard promotion={promotion} compact />
    </aside>
  ) : null;
}

/** A sponsor's logo, or its name when it has none, leading to its site. */
export async function SponsorMark({
  sponsor,
  large = false,
}: {
  sponsor: SponsorView;
  large?: boolean;
}) {
  const t = await getTranslations();

  return (
    <a
      href={sponsor.url}
      target="_blank"
      rel={SPONSORED_REL}
      data-promo-id={sponsor.id}
      className="inline-flex items-center rounded-md font-heading font-bold text-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {sponsor.logoUrl ? (
        <RemoteImage
          src={sponsor.logoUrl}
          alt={sponsor.name}
          width={large ? 240 : 140}
          height={large ? 48 : 28}
          className={cn("w-auto object-contain", large ? "h-12" : "h-7")}
        />
      ) : (
        sponsor.name
      )}
      <span className="sr-only">{t(" (abre noutro separador)")}</span>
    </a>
  );
}

/** The platform's sponsors, in the foot of every page. Nothing when there are none. */
export async function SponsorStrip() {
  const t = await getTranslations();

  const sponsors = await platformSponsors();
  if (sponsors.length === 0) {
    return null;
  }
  return (
    <div data-sponsors="platform" className="border-b">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-6 sm:px-6">
        <p className="text-sm text-muted-foreground">
          <Link
            href="/patrocinadores"
            className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t("Com o apoio de")}
          </Link>
        </p>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {sponsors.map((sponsor) => (
            <li key={sponsor.id}>
              <SponsorMark sponsor={sponsor} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Who supports a category, under its name. */
export async function CategorySponsors({ category }: { category: string }) {
  const t = await getTranslations();

  const sponsors = await categorySponsors(category);
  if (sponsors.length === 0) {
    return null;
  }
  return (
    <p
      data-sponsors="category"
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground"
    >
      {t("Categoria apoiada por")}
      {sponsors.map((sponsor) => (
        <SponsorMark key={sponsor.id} sponsor={sponsor} />
      ))}
    </p>
  );
}
