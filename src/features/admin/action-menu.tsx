"use client";

import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertDialog } from "radix-ui";
import { type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface AdminMenuAction {
  label: string;
  description: string;
  content: ReactNode;
  destructive?: boolean;
  irreversible?: boolean;
}

export function AdminActionMenu({ name, actions }: { name: string; actions: AdminMenuAction[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const action = actions.find((item) => item.label === selected);

  function restoreFocus(event: Event) {
    event.preventDefault();
    trigger.current?.focus();
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button ref={trigger} variant="outline" aria-label={`Acções de ${name}`}>
            Acções
            <HugeiconsIcon icon={MoreHorizontalIcon} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-max max-w-72"
          onCloseAutoFocus={(event) => {
            if (action) {
              event.preventDefault();
            }
          }}
        >
          {actions.map((item) => (
            <DropdownMenuItem
              key={item.label}
              variant={item.destructive ? "destructive" : "default"}
              className="px-3 py-2"
              onSelect={() => {
                setSelected(item.label);
              }}
            >
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {action?.irreversible ? (
        <AlertDialog.Root
          open
          onOpenChange={() => {
            setSelected(null);
          }}
        >
          <AlertDialog.Portal>
            <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
            <AlertDialog.Content
              className="fixed top-1/2 left-1/2 z-50 max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 space-y-4 overflow-y-auto rounded-xl bg-popover p-5 text-popover-foreground shadow-lg outline-none"
              onCloseAutoFocus={restoreFocus}
            >
              <AlertDialog.Title className="font-heading text-lg font-semibold text-balance">
                {action.label}
              </AlertDialog.Title>
              <AlertDialog.Description className="text-sm text-pretty text-muted-foreground">
                {action.description}
              </AlertDialog.Description>
              {action.content}
              <AlertDialog.Cancel asChild>
                <Button variant="outline">Cancelar</Button>
              </AlertDialog.Cancel>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      ) : (
        <Dialog
          open={Boolean(action)}
          onOpenChange={() => {
            setSelected(null);
          }}
        >
          {action && (
            <DialogContent
              className="max-h-[85dvh] overflow-y-auto sm:max-w-lg"
              onCloseAutoFocus={restoreFocus}
            >
              <DialogHeader className="pr-8">
                <DialogTitle className="text-lg text-balance">{action.label}</DialogTitle>
                <DialogDescription className="text-pretty">{action.description}</DialogDescription>
              </DialogHeader>
              {action.content}
            </DialogContent>
          )}
        </Dialog>
      )}
    </>
  );
}
