"use client";

import NextLink from "next/link";
import { type ComponentProps, useSyncExternalStore } from "react";

import { localizedHref } from "@/features/i18n/locale";
import { useLocale } from "@/features/i18n/locale-provider";

interface Connection extends EventTarget {
  saveData?: boolean;
  effectiveType?: string;
}

function connection(): Connection | undefined {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

/** A 2G connection, or a person who asked their browser to save data. */
function isConstrained(): boolean {
  const current = connection();
  return current?.saveData === true || /(^|-)2g$/.test(current?.effectiveType ?? "");
}

function subscribe(notify: () => void): () => void {
  const current = connection();
  current?.addEventListener("change", notify);
  return () => current?.removeEventListener("change", notify);
}

/**
 * The site's link. Like the framework's, except that on a 2G connection, or
 * with data saving on, it does not fetch the pages ahead of the click: there
 * the bytes are better spent on the page the person is waiting for.
 * Browsers that do not say how they are connected keep the usual behaviour.
 */
export function Link({ prefetch, href, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const constrained = useSyncExternalStore(subscribe, isConstrained, () => false);
  const destination = typeof href === "string" ? localizedHref(href, locale) : href;
  return <NextLink href={destination} prefetch={constrained ? false : prefetch} {...props} />;
}
