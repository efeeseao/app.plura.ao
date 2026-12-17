"use client";

import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Copies the address of the page being read. */
export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        void navigator.clipboard.writeText(window.location.href).then(() => {
          toast.success("Link copiado.");
          setCopied(true);
          window.setTimeout(() => {
            setCopied(false);
          }, 2000);
        });
      }}
    >
      <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} />
      Copiar link
    </Button>
  );
}
