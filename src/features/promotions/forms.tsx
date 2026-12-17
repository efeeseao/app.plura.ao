"use client";

import { Image01Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/features/auth/form-parts";
import { SelectField } from "@/features/onboarding/onboarding-flow";
import { IMAGE_TYPES, useUploadThing } from "@/features/profile/uploadthing";
import { type PromotionState, savePromotion, saveSponsor } from "@/features/promotions/actions";
import { slots } from "@/features/promotions/rules";

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * An image by its address: typed, or filled in by sending a file. The key of
 * a file sent here goes with the form, so the file is deleted when replaced.
 */
function ImageField({
  label,
  hint,
  urlName,
  keyName,
  initialUrl,
  initialKey,
  error,
  uploads,
}: {
  label: string;
  hint: string;
  urlName: string;
  keyName: string;
  initialUrl: string;
  initialKey: string;
  error?: string;
  uploads: boolean;
}) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(initialUrl);
  const [key, setKey] = useState(initialKey);
  const [problem, setProblem] = useState<string>();
  const { startUpload, isUploading } = useUploadThing("promotionImage", {
    onClientUploadComplete: (files) => {
      const sent = files[0]?.serverData;
      if (sent) {
        setUrl(sent.url);
        setKey(sent.key);
      }
    },
    onUploadError: (uploadError) => {
      setProblem(uploadError.message || "Não foi possível enviar. Tente outra vez.");
    },
  });
  const shown = error ?? problem;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-wrap items-center gap-2">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- a preview of the address typed
          <img src={url} alt="" className="size-11 rounded-lg border object-cover" />
        )}
        <Input
          id={id}
          name={urlName}
          value={url}
          inputMode="url"
          placeholder="https://"
          className="h-11 min-w-0 flex-1 bg-background"
          aria-invalid={shown ? true : undefined}
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            setUrl(event.currentTarget.value);
            // An address typed by hand is not the file that was sent.
            setKey("");
          }}
        />
        <input type="hidden" name={keyName} value={key} />
        {uploads && (
          <>
            <input
              ref={picker}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) {
                  return;
                }
                if (!IMAGE_TYPES.includes(file.type)) {
                  setProblem("Escolha uma imagem JPG, PNG ou WebP.");
                  return;
                }
                if (file.size > MAX_BYTES) {
                  setProblem("A imagem pode ter até 2 MB.");
                  return;
                }
                setProblem(undefined);
                void startUpload([file]);
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={isUploading}
              onClick={() => picker.current?.click()}
            >
              <HugeiconsIcon
                icon={isUploading ? Loading03Icon : Image01Icon}
                className={isUploading ? "animate-spin" : undefined}
              />
              {isUploading ? "A enviar" : "Enviar imagem"}
            </Button>
          </>
        )}
      </div>
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {hint}
      </p>
      {shown && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {shown}
        </p>
      )}
    </div>
  );
}

/** Sends a form to an action without the browser clearing it when something is wrong. */
function useSaved(
  action: (state: PromotionState, form: FormData) => Promise<PromotionState>,
  onDone?: () => void,
) {
  const [state, setState] = useState<PromotionState>({});
  const [pending, startTransition] = useTransition();
  const submit = (form: HTMLFormElement) => {
    const data = new FormData(form);
    startTransition(async () => {
      const next = await action({}, data);
      setState(next);
      if (next.done) {
        onDone?.();
      }
    });
  };
  return { state, pending, submit };
}

function Outcome({ state }: { state: PromotionState }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.errors && (
        <p role="alert" className="text-sm font-medium text-destructive">
          Corrija os campos assinalados.
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          {state.done}
        </p>
      )}
    </>
  );
}

export interface PromotionFormValues {
  id: string;
  slot: string;
  sponsored: boolean;
  advertiser: string;
  title: string;
  text: string;
  cta: string;
  url: string;
  imageUrl: string;
  imageKey: string;
  startsOn: string;
  endsOn: string;
  position: number;
}

/** Creates a promotion, or changes one. */
export function PromotionForm({
  promotion,
  today,
  uploads,
}: {
  promotion?: PromotionFormValues;
  /** The day a new promotion starts on unless told otherwise. */
  today: string;
  uploads: boolean;
}) {
  const id = useId();
  const [version, setVersion] = useState(0);
  const { state, pending, submit } = useSaved(savePromotion, () => {
    // A new one was created: start the form again, empty.
    if (!promotion) {
      setVersion((value) => value + 1);
    }
  });
  const errors = state.errors ?? {};

  return (
    <form
      key={version}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      {promotion && <input type="hidden" name="id" value={promotion.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Espaço"
          name="slot"
          placeholder="Escolha o espaço"
          defaultValue={promotion?.slot ?? ""}
          error={errors.slot}
        >
          {slots.map((slot) => (
            <option key={slot.value} value={slot.value}>
              {slot.label}
            </option>
          ))}
        </SelectField>
        <Field
          label="Patrocinador"
          name="advertiser"
          maxLength={60}
          placeholder="Banco Exemplo"
          defaultValue={promotion?.advertiser}
          hint="Aparece ao lado da palavra Patrocinado."
          error={errors.advertiser}
        />
      </div>
      <label className="flex items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          name="sponsored"
          defaultChecked={promotion?.sponsored ?? true}
          className="mt-0.5 size-4 accent-[var(--color-navy)]"
        />
        <span>
          <span className="font-medium">É conteúdo pago</span>
          <span className="block text-muted-foreground">
            Fica identificado como patrocinado. Desmarque só para avisos da própria Plura.
          </span>
        </span>
      </label>
      <Field
        label="Título"
        name="title"
        maxLength={90}
        placeholder="Conta para quem cria"
        defaultValue={promotion?.title}
        error={errors.title}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-text`}>Texto</Label>
        <Textarea
          id={`${id}-text`}
          name="text"
          rows={2}
          maxLength={200}
          defaultValue={promotion?.text}
          placeholder="Uma frase. A faixa do topo não o mostra."
          aria-invalid={errors.text ? true : undefined}
        />
        {errors.text && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {errors.text}
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Leva a"
          name="url"
          inputMode="url"
          placeholder="https://"
          defaultValue={promotion?.url}
          error={errors.url}
        />
        <Field
          label="Texto da ligação"
          name="cta"
          maxLength={30}
          placeholder="Saber mais"
          defaultValue={promotion?.cta}
          error={errors.cta}
        />
      </div>
      <ImageField
        label="Imagem"
        hint="Obrigatória no carrossel (16:9 fica melhor). JPG, PNG ou WebP até 2 MB."
        urlName="imageUrl"
        keyName="imageKey"
        initialUrl={promotion?.imageUrl ?? ""}
        initialKey={promotion?.imageKey ?? ""}
        error={errors.imageUrl}
        uploads={uploads}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          label="Primeiro dia"
          name="startsOn"
          type="date"
          defaultValue={promotion?.startsOn ?? today}
          error={errors.startsOn}
        />
        <Field
          label="Último dia"
          name="endsOn"
          type="date"
          defaultValue={promotion?.endsOn}
          hint="Vazio: sem fim marcado."
          error={errors.endsOn}
        />
        <Field
          label="Posição"
          name="position"
          type="number"
          min={0}
          max={999}
          defaultValue={promotion?.position ?? 0}
          hint="A mais baixa aparece primeiro."
          error={errors.position}
        />
      </div>
      <Outcome state={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {promotion ? "Guardar alterações" : "Criar publicidade"}
        </Button>
      </div>
    </form>
  );
}

export interface SponsorFormValues {
  id: string;
  name: string;
  url: string;
  logoUrl: string;
  logoKey: string;
  category: string;
  position: number;
}

/** Adds a sponsor, or changes one. */
export function SponsorForm({
  sponsor,
  categories,
  uploads,
}: {
  sponsor?: SponsorFormValues;
  categories: { key: string; name: string }[];
  uploads: boolean;
}) {
  const [version, setVersion] = useState(0);
  const { state, pending, submit } = useSaved(saveSponsor, () => {
    if (!sponsor) {
      setVersion((value) => value + 1);
    }
  });
  const errors = state.errors ?? {};

  return (
    <form
      key={version}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      {sponsor && <input type="hidden" name="id" value={sponsor.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nome"
          name="name"
          maxLength={60}
          placeholder="Banco Exemplo"
          defaultValue={sponsor?.name}
          error={errors.name}
        />
        <Field
          label="Site"
          name="url"
          inputMode="url"
          placeholder="https://"
          defaultValue={sponsor?.url}
          error={errors.url}
        />
      </div>
      <ImageField
        label="Logótipo"
        hint="Opcional: sem ele mostra-se o nome. JPG, PNG ou WebP até 2 MB, de preferência com fundo transparente."
        urlName="logoUrl"
        keyName="logoKey"
        initialUrl={sponsor?.logoUrl ?? ""}
        initialKey={sponsor?.logoKey ?? ""}
        error={errors.logoUrl}
        uploads={uploads}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Apoia"
          name="category"
          placeholder="Toda a plataforma"
          defaultValue={sponsor?.category ?? ""}
          error={errors.category}
        >
          {categories.map((category) => (
            <option key={category.key} value={category.key}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <Field
          label="Posição"
          name="position"
          type="number"
          min={0}
          max={999}
          defaultValue={sponsor?.position ?? 0}
          hint="A mais baixa aparece primeiro."
          error={errors.position}
        />
      </div>
      <Outcome state={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {sponsor ? "Guardar alterações" : "Adicionar patrocinador"}
        </Button>
      </div>
    </form>
  );
}
