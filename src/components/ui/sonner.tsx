"use client";

import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { useTranslations } from "@/features/i18n/use-translations";
import { useTheme } from "@/features/theme/use-theme";

/**
 * Where the site's short messages show: what was done and what could not be
 * done. Problems with one field of a form stay next to that field.
 */
function Toaster(props: ToasterProps) {
  const t = useTranslations();
  const { dark } = useTheme();
  return (
    <Sonner
      theme={dark ? "dark" : "light"}
      position="bottom-right"
      closeButton
      containerAriaLabel={t("Avisos")}
      icons={{
        success: <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4.5" />,
        error: <HugeiconsIcon icon={Alert02Icon} className="size-4.5" />,
        warning: <HugeiconsIcon icon={Alert02Icon} className="size-4.5" />,
        info: <HugeiconsIcon icon={InformationCircleIcon} className="size-4.5" />,
        loading: <HugeiconsIcon icon={Loading03Icon} className="size-4.5 animate-spin" />,
      }}
      toastOptions={{
        // Long enough to read a full sentence; a problem stays a little longer.
        duration: 6000,
        closeButtonAriaLabel: t("Fechar"),
        classNames: {
          toast: "font-sans",
          title: "text-sm font-medium text-pretty",
          error: "[&_[data-icon]]:text-destructive",
        },
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
