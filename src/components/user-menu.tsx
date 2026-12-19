"use client";

import {
  Bookmark02Icon,
  FolderOpenIcon,
  Logout01Icon,
  Settings01Icon,
  Shield01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTransition } from "react";

import { Avatar } from "@/components/avatar";
import { VerifiedBadge } from "@/components/badge/verified-badge";
import { Link } from "@/components/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/actions";
import { useTranslations } from "@/features/i18n/use-translations";
import { profileVerification } from "@/lib/badges";

interface UserMenuProps {
  name: string;
  image: string | null;
  username: string;
  verified: boolean;
  /** Shows the way into the administration area. */
  staff?: boolean;
}

export function UserMenu({ name, image, username, verified, staff = false }: UserMenuProps) {
  const t = useTranslations();
  const [, startTransition] = useTransition();
  const menuLabel = t("Abrir o menu da conta");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={verified ? `${menuLabel} · ${t(profileVerification.name)}` : menuLabel}
        className="relative rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar name={name} image={image} />
        {verified && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -bottom-0.5 grid place-items-center rounded-full bg-background p-px"
          >
            <VerifiedBadge className="size-4" />
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate font-medium text-foreground">{name}</span>
          <span className="truncate font-normal">@{username}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/@${username}`}>
            <HugeiconsIcon icon={UserIcon} />
            {t("Ver o meu perfil")}
          </Link>
        </DropdownMenuItem>
        {/* The team does not publish, so it has no projects of its own to list. */}
        {!staff && (
          <DropdownMenuItem asChild>
            <Link href="/projectos/meus">
              <HugeiconsIcon icon={FolderOpenIcon} />
              {t("Os meus projectos")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/favoritos">
            <HugeiconsIcon icon={Bookmark02Icon} />
            {t("Favoritos")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/definicoes/perfil">
            <HugeiconsIcon icon={Settings01Icon} />
            {t("Definições")}
          </Link>
        </DropdownMenuItem>
        {staff && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <HugeiconsIcon icon={Shield01Icon} />
              {t("Administração")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            startTransition(async () => {
              await signOut();
            });
          }}
        >
          <HugeiconsIcon icon={Logout01Icon} />
          {t("Sair")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
