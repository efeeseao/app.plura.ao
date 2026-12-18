"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { useLocale } from "@/features/i18n/locale-provider";
import { translations } from "@/features/i18n/translate";

const ID = "offline";

/**
 * Says when the device loses its connection, and when it comes back, so that
 * a click that does nothing has an explanation.
 */
export function OfflineNotice() {
  const locale = useLocale();
  useEffect(() => {
    const t = translations(locale);
    const offline = () => {
      toast.error(t("Está sem ligação à internet."), {
        id: ID,
        description: t("O que fizer agora pode não ficar guardado."),
        duration: Infinity,
        closeButton: false,
      });
    };
    const online = () => {
      toast.success(t("Ligação restabelecida."), {
        id: ID,
        description: undefined,
        duration: 4000,
      });
    };
    if (!navigator.onLine) {
      offline();
    }
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, [locale]);
  return null;
}
