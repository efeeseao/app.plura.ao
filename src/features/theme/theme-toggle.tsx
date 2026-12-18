"use client";

import { ComputerIcon, Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslations } from "@/features/i18n/use-translations";
import { isTheme } from "@/features/theme/theme";
import { useTheme } from "@/features/theme/use-theme";

const options = [
  { value: "system", label: "Sistema", icon: ComputerIcon },
  { value: "light", label: "Claro", icon: Sun03Icon },
  { value: "dark", label: "Escuro", icon: Moon02Icon },
] as const;

/** Chooses between the light theme, the dark one, and whatever the device uses. */
export function ThemeToggle() {
  const t = useTranslations();
  const { theme, dark, setTheme } = useTheme();
  const current = options.find((option) => option.value === theme) ?? options[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={t`Tema: ${t(current.label)}. Mudar o tema`}
          title={t("Mudar o tema")}
          data-theme-toggle
        >
          <HugeiconsIcon icon={dark ? Moon02Icon : Sun03Icon} className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel>{t("Tema")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => {
            if (isTheme(value)) {
              setTheme(value);
            }
          }}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <HugeiconsIcon icon={option.icon} />
              {t(option.label)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
