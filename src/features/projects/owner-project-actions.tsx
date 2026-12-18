"use client";

import {
  Cancel01Icon,
  ChartBarLineIcon,
  Delete02Icon,
  Megaphone01Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  StarIcon,
  ViewIcon,
  ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRef, useState } from "react";

import { FormButton } from "@/components/form-button";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cancelSubmission, deleteProject, withdrawProject } from "@/features/projects/actions";
import { canSubmit } from "@/features/projects/options";

const changes = {
  cancel: {
    label: "Cancelar envio",
    icon: Cancel01Icon,
    description: "O projecto volta a rascunho e poderá ser enviado novamente.",
    run: cancelSubmission,
  },
  withdraw: {
    label: "Retirar da Plura",
    icon: ViewOffIcon,
    description:
      "O projecto deixa de estar visível ao público. Poderá enviá-lo novamente para revisão.",
    run: withdrawProject,
  },
  delete: {
    label: "Apagar projecto",
    icon: Delete02Icon,
    description: "O projecto e as suas imagens serão apagados definitivamente.",
    run: deleteProject,
  },
} as const;

const changesByStatus: Partial<Record<string, keyof typeof changes>> = {
  "in-review": "cancel",
  published: "withdraw",
};

export function OwnerProjectActions({
  id,
  name,
  status,
  publicHref,
}: {
  id: string;
  name: string;
  status: string;
  publicHref: string | null;
}) {
  const [selected, setSelected] = useState<keyof typeof changes | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const editor = `/publicar/${id}`;
  const change = selected ? changes[selected] : null;
  const availableChange = canSubmit(status) ? "delete" : changesByStatus[status];

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={`Acções de ${name}`}
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44"
          onCloseAutoFocus={(event) => {
            if (change) {
              event.preventDefault();
            }
          }}
        >
          {status !== "in-review" && (
            <DropdownMenuItem asChild>
              <Link href={editor}>
                <HugeiconsIcon icon={PencilEdit02Icon} aria-hidden="true" />
                Editar
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href={publicHref ?? `${editor}/previsualizar`}>
              <HugeiconsIcon icon={ViewIcon} aria-hidden="true" />
              {status === "published" ? "Ver página" : "Pré-visualizar"}
            </Link>
          </DropdownMenuItem>
          {status === "published" && (
            <>
              <DropdownMenuItem asChild>
                <Link href={`${editor}/anunciar`}>
                  <HugeiconsIcon icon={Megaphone01Icon} aria-hidden="true" />
                  Anunciar
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`${editor}/metricas`}>
                  <HugeiconsIcon icon={ChartBarLineIcon} aria-hidden="true" />
                  Métricas
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`${editor}/destacar`}>
                  <HugeiconsIcon icon={StarIcon} aria-hidden="true" />
                  Destacar
                </Link>
              </DropdownMenuItem>
            </>
          )}
          {availableChange && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant={availableChange === "delete" ? "destructive" : "default"}
                onSelect={() => {
                  setSelected(availableChange);
                }}
              >
                <HugeiconsIcon icon={changes[availableChange].icon} aria-hidden="true" />
                {changes[availableChange].label}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={change !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
          }
        }}
      >
        {change && (
          <DialogContent
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              trigger.current?.focus();
            }}
          >
            <DialogHeader>
              <DialogTitle>{change.label}</DialogTitle>
              <DialogDescription>{change.description}</DialogDescription>
            </DialogHeader>
            <form
              action={async (data) => {
                await change.run(data);
                setSelected(null);
              }}
            >
              <input type="hidden" name="projectId" value={id} />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Voltar
                  </Button>
                </DialogClose>
                <FormButton variant={selected === "delete" ? "destructive" : "default"}>
                  {change.label}
                </FormButton>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
