"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Shows, once, the message a redirect left in the address, and takes it out
 * of the address so that reloading the page does not show it again.
 */
export function FlashToast({ message, tone }: { message: string; tone: "success" | "error" }) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    // The id keeps a second run of this effect from showing the message twice.
    toast[tone](message, { id: `flash:${message}` });
    router.replace(pathname, { scroll: false });
  }, [message, tone, pathname, router]);
  return null;
}
