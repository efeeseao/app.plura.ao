"use client";

import { ArrowLeft01Icon, ArrowRight01Icon, PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useState } from "react";

import { Link } from "@/components/link";
import { RemoteImage } from "@/components/remote-image";
import { useTranslations } from "@/features/i18n/use-translations";
import { cn } from "@/lib/utils";

export interface Slide {
  id: string;
  title: string;
  text: string;
  cta: string;
  url: string;
  imageUrl: string;
  /** "Patrocinado por ...", or nothing for one of Plura's own notices. */
  label: string;
}

const SECONDS = 7;

const control =
  "flex size-9 items-center justify-center rounded-full border bg-background/90 outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * The slides on the home page. They move on by themselves unless
 * the person asked for less motion, is pointing at them, has the keyboard
 * inside them or pressed pause.
 */
export function Carousel({ slides }: { slides: Slide[] }) {
  const t = useTranslations();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const many = slides.length > 1;
  const current = slides[index % slides.length];

  useEffect(() => {
    if (!many || paused || held) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % slides.length);
    }, SECONDS * 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [many, paused, held, slides.length]);

  if (!current) {
    return null;
  }
  const title = t(current.title);
  const move = (step: number) => {
    setIndex((value) => (value + step + slides.length) % slides.length);
  };

  return (
    <section
      aria-roledescription={t("carrossel")}
      aria-label={t("Destaques e publicidade")}
      data-promotion="carousel"
      className="relative overflow-hidden rounded-2xl border bg-card"
      onMouseEnter={() => {
        setHeld(true);
      }}
      onMouseLeave={() => {
        setHeld(false);
      }}
      onFocus={() => {
        setHeld(true);
      }}
      onBlur={() => {
        setHeld(false);
      }}
    >
      <div
        role="group"
        data-promo-id={current.id}
        aria-roledescription={t("diapositivo")}
        aria-label={t`${(index % slides.length) + 1} de ${slides.length}`}
        aria-live={paused || held ? "polite" : "off"}
        className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      >
        <div className="flex flex-col justify-center gap-2 px-5 py-6 sm:px-8 sm:py-8">
          {current.label && (
            <p className="text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase">
              {current.label}
            </p>
          )}
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-balance break-words">
            {title}
          </h2>
          {current.text && (
            <p className="text-pretty break-words text-muted-foreground">{t(current.text)}</p>
          )}
          <p className="mt-2">
            <Link
              href={current.url}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t(current.cta || "Saber mais")}
              <span className="sr-only">{t` sobre ${title} (abre noutro separador)`}</span>
            </Link>
          </p>
        </div>
        <div className="relative order-first aspect-video bg-slate-500 sm:order-none sm:aspect-auto sm:min-h-56">
          <RemoteImage
            src={current.imageUrl}
            alt=""
            width={640}
            height={360}
            sizes="(min-width: 1200px) 576px, (min-width: 640px) 52vw, 100vw"
            className="absolute inset-0 size-full object-contain p-3"
          />
        </div>
      </div>
      {many && (
        <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 sm:px-6">
          <ul className="flex items-center gap-1.5">
            {slides.map((slide, position) => (
              <li key={slide.id}>
                <button
                  type="button"
                  aria-label={t`Ver o diapositivo ${position + 1}: ${t(slide.title)}`}
                  aria-current={position === index % slides.length ? "true" : undefined}
                  className={cn(
                    "block h-2 w-2 rounded-full bg-foreground/25 outline-none hover:bg-foreground/50 focus-visible:ring-3 focus-visible:ring-ring/50",
                    position === index % slides.length && "w-6 bg-foreground",
                  )}
                  onClick={() => {
                    setIndex(position);
                  }}
                />
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className={control}
              aria-label={paused ? t("Retomar a passagem") : t("Parar a passagem")}
              onClick={() => {
                setPaused((value) => !value);
              }}
            >
              <HugeiconsIcon icon={paused ? PlayIcon : PauseIcon} className="size-4" />
            </button>
            <button
              type="button"
              className={control}
              aria-label={t("Diapositivo anterior")}
              onClick={() => {
                move(-1);
              }}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            </button>
            <button
              type="button"
              className={control}
              aria-label={t("Diapositivo seguinte")}
              onClick={() => {
                move(1);
              }}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
