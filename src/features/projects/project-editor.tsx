"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { type Path, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Link } from "@/components/link";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/features/auth/form-parts";
import { Choice } from "@/features/onboarding/choice";
import { saveProject, submitProject } from "@/features/projects/actions";
import { type CreditRow, CreditsEditor } from "@/features/projects/credits-editor";
import { GalleryUploader, LogoUploader } from "@/features/projects/image-uploaders";
import { projectLink, VIDEO_HOSTS } from "@/features/projects/links";
import {
  angolaTieOptions,
  availabilityOptions,
  canSubmit,
  customerTypeOptions,
  linkFields,
  monetizationOptions,
  needsMainUrl,
  requestOptions,
  sourceCodeOptions,
  stageOptions,
} from "@/features/projects/options";
import {
  DESCRIPTION_MAX,
  draftSchema,
  MAX_SECONDARY_CATEGORIES,
  NAME_MAX,
  type ProjectValues,
  TAGLINE_MAX,
} from "@/features/projects/schema";
import type { SimilarProject } from "@/features/projects/similar";
import { cancelRevision, discardRevision, submitRevision } from "@/features/revisions/actions";
import { categoryGroups } from "@/lib/categories";
import { type CountryOption } from "@/lib/countries";
import { provinces } from "@/lib/provinces";
import { parseHttpsUrl } from "@/lib/urls";
import { cn } from "@/lib/utils";

const steps = ["Essencial", "Apresentação", "Links e detalhes", "Criadores e envio"] as const;

const taggedFields = [
  { field: "mainUrl", label: "Link principal" },
  ...linkFields,
  { field: "videoUrl", label: "Vídeo" },
] as const;

/** How long after the last keystroke the draft is saved. */
const SAVE_DELAY_MS = 1200;

type SaveState = "idle" | "saving" | "saved" | "invalid" | "error";

const saveText: Record<SaveState, string> = {
  idle: "",
  saving: "A guardar…",
  saved: "Rascunho guardado",
  invalid: "Corrija os campos assinalados para guardar",
  error: "Não foi possível guardar. Tentamos outra vez quando alterar algo.",
};

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2.5">
      <legend className="font-heading text-base font-semibold">{title}</legend>
      {hint && <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>}
      {children}
    </fieldset>
  );
}

function CategoryOptions() {
  return categoryGroups.map((group) => (
    <optgroup key={group.key} label={group.name}>
      {group.categories.map((category) => (
        <option key={category.key} value={category.key}>
          {category.name}
        </option>
      ))}
    </optgroup>
  ));
}

export interface ProjectEditorProps {
  projectId: string;
  status: string;
  defaults: ProjectValues;
  /** On a published project: the changes waiting to be sent or decided, if any. */
  proposal: { status: string; note: string | null } | null;
  logoUrl: string | null;
  images: { id: string; url: string }[];
  credits: CreditRow[];
  countries: CountryOption[];
  uploadsEnabled: boolean;
  /** Public projects that share a link with this one, as it was when the page opened. */
  similar: SimilarProject[];
}

/** Says that a link of this project is already in the directory. A warning, never a refusal. */
function SimilarNotice({ similar }: { similar: SimilarProject[] }) {
  if (similar.length === 0) {
    return null;
  }
  return (
    <div
      role="status"
      data-similar={similar.length}
      className="rounded-lg border border-amber-500/60 bg-amber-400/15 px-3 py-2.5 text-sm"
    >
      <p>
        <span className="font-semibold">
          {similar.length === 1
            ? "Já há um projecto publicado com um destes links."
            : "Já há projectos publicados com estes links."}
        </span>{" "}
        Se for o mesmo projecto, não o publique outra vez. Se forem projectos diferentes, pode
        continuar: a equipa vê este aviso ao rever.
      </p>
      <ul className="mt-1.5 flex flex-col gap-1">
        {similar.map((project) => (
          <li key={project.id}>
            <Link
              href={`/projectos/${project.slug ?? ""}`}
              target="_blank"
              className="font-medium underline underline-offset-4"
            >
              {project.name}
            </Link>
            {project.own && <span className="text-muted-foreground"> (seu)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProjectEditor({
  projectId,
  status,
  defaults,
  proposal: initialProposal,
  logoUrl,
  images,
  credits,
  countries,
  uploadsEnabled,
  similar: initialSimilar,
}: ProjectEditorProps) {
  const [similar, setSimilar] = useState(initialSimilar);
  const form = useForm<ProjectValues, unknown, ProjectValues>({
    resolver: zodResolver(draftSchema),
    defaultValues: defaults,
    mode: "onChange",
  });
  const { register, control, setValue, setError, getValues, trigger, formState } = form;
  const errors = formState.errors;
  const [step, setStep] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  // Which of the step's buttons is running, so that only that one shows it.
  const [busy, setBusy] = useState<"submit" | "send" | "cancel" | "discard">();
  const submitting = busy !== undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const descriptionId = useId();
  const taglineId = useId();

  // In review nothing can change. Once published, changes to the fields that
  // define the page are kept as a proposal, and locked while the team has it.
  const locked = status === "in-review";
  const published = status === "published";
  const [proposal, setProposal] = useState(initialProposal?.status ?? null);
  const material = locked || proposal === "pending";

  const [name, tagline, description, secondary, availability, baseCountry] = useWatch({
    control,
    name: ["name", "tagline", "description", "secondaryCategories", "availability", "baseCountry"],
  });

  const tagLinks = useWatch({ control, name: "tagLinks" });
  const outgoingLinks = useWatch({ control, name: taggedFields.map((item) => item.field) });
  const taggedLinks = tagLinks
    ? taggedFields.flatMap((item, index) => {
        const href = parseHttpsUrl(
          outgoingLinks[index] ?? "",
          item.field === "videoUrl" ? VIDEO_HOSTS : undefined,
        );
        return href ? [{ ...item, href: projectLink(href, true) }] : [];
      })
    : [];

  // One save at a time. A change made while saving is saved right after.
  const saving = useRef(false);
  const again = useRef(false);
  const save = useCallback(async (): Promise<boolean> => {
    if (saving.current) {
      again.current = true;
      return false;
    }
    saving.current = true;
    let saved = false;
    do {
      again.current = false;
      saved = false;
      if (!(await trigger())) {
        setSaveState("invalid");
        continue;
      }
      setSaveState("saving");
      try {
        const state = await saveProject(projectId, getValues());
        for (const [field, message] of Object.entries(state.fieldErrors ?? {})) {
          setError(field as Path<ProjectValues>, { message });
        }
        saved = Boolean(state.done);
        if (state.proposal !== undefined) {
          setProposal(state.proposal);
        }
        if (state.similar) {
          setSimilar(state.similar);
        }
        setSaveState(saved ? "saved" : state.fieldErrors ? "invalid" : "error");
        if (state.error) {
          toast.error(state.error);
        }
      } catch {
        setSaveState("error");
      }
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- set by another call while this one waits
    } while (again.current);
    saving.current = false;
    return saved;
  }, [getValues, projectId, setError, trigger]);

  // The draft saves itself a moment after the last change.
  const timer = useRef<number>(undefined);
  const scheduleSave = () => {
    if (locked) {
      return;
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void save();
    }, SAVE_DELAY_MS);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  const goTo = (next: number) => {
    setStep(next);
    heading.current?.focus();
  };

  const submit = async () => {
    setBusy("submit");
    window.clearTimeout(timer.current);
    // Send what is on the screen, not what was saved a moment ago.
    if (await save()) {
      const state = await submitProject(projectId);
      for (const [field, message] of Object.entries(state.fieldErrors ?? {})) {
        setError(field as Path<ProjectValues>, { message });
      }
      if (state.error) {
        toast.error(state.error);
      }
      if (state.step !== undefined) {
        goTo(state.step);
      }
    } else {
      toast.error("Corrija os campos assinalados antes de enviar.");
    }
    setBusy(undefined);
  };

  /** Sends, takes back or throws away the changes proposed to a published project. */
  const decideProposal = async (what: "send" | "cancel" | "discard") => {
    setBusy(what);
    window.clearTimeout(timer.current);
    try {
      if (what === "send" && !(await save())) {
        toast.error("Corrija os campos assinalados antes de enviar.");
        return;
      }
      const state = await (what === "send"
        ? submitRevision(projectId)
        : what === "cancel"
          ? cancelRevision(projectId)
          : discardRevision(projectId));
      for (const [field, message] of Object.entries(state.fieldErrors ?? {})) {
        setError(field as Path<ProjectValues>, { message });
      }
      if (state.error) {
        toast.error(state.error);
      }
      if (state.step !== undefined) {
        goTo(state.step);
      }
      if (state.outcome === "discarded") {
        // The form goes back to the published page.
        window.location.reload();
        return;
      }
      if (state.outcome) {
        setProposal(state.outcome === "applied" ? null : state.outcome);
        toast.success(
          state.outcome === "applied"
            ? "Alterações publicadas. Já estão na página do projecto."
            : state.outcome === "pending"
              ? "Alterações enviadas. A equipa da Plura responde em breve."
              : "Envio cancelado. Pode continuar a editar.",
        );
      }
    } catch {
      toast.error("Não foi possível concluir. Tente outra vez.");
    } finally {
      setBusy(undefined);
    }
  };

  /** A change made in code counts like one typed: it validates and saves. */
  const change = <Key extends keyof ProjectValues>(field: Key, value: ProjectValues[Key]) => {
    // @ts-expect-error -- react-hook-form cannot tie the value to a generic field name
    setValue(field, value, { shouldDirty: true, shouldValidate: true });
    scheduleSave();
  };

  const secondaryAt = (index: number) => secondary.at(index) ?? "";
  const setSecondary = (index: number, value: string) => {
    const next = [...secondary];
    next[index] = value;
    change(
      "secondaryCategories",
      next.filter((item, position) => item !== "" && next.indexOf(item) === position),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Passos" className="-mx-1 overflow-x-auto">
        <ol className="flex gap-1 px-1 pb-1">
          {steps.map((title, index) => (
            <li key={title}>
              <button
                type="button"
                aria-current={index === step ? "step" : undefined}
                onClick={() => {
                  goTo(index);
                }}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  index === step
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {index + 1}. {title}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            ref={heading}
            tabIndex={-1}
            className="font-heading text-xl font-bold tracking-tight outline-none"
          >
            {steps[step]}
          </h2>
          <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {saveState === "saving" && (
              <HugeiconsIcon icon={Loading03Icon} className="size-4 animate-spin" />
            )}
            {saveState === "saved" && <HugeiconsIcon icon={Tick02Icon} className="size-4" />}
            {(saveState === "invalid" || saveState === "error") && (
              <HugeiconsIcon icon={Alert02Icon} className="size-4 text-destructive" />
            )}
            {published && saveState === "saved" ? "Alterações guardadas" : saveText[saveState]}
          </p>
        </div>

        {/* Every answer typed or picked in here bubbles up, after the form has taken it in. */}
        <div className="mt-5 flex flex-col gap-6" onChange={scheduleSave}>
          {step === 0 && (
            <>
              {published && (
                <p className="rounded-lg border bg-background px-3 py-2.5 text-sm text-muted-foreground">
                  {proposal === "pending"
                    ? "As alterações que propôs estão em revisão. Até a equipa decidir, o nome, as descrições, as categorias e os links ficam como estão. Para os mudar, cancele o envio no último passo."
                    : "O projecto está publicado. Pode mudar o nome, as descrições, as categorias e os links, mas essas alterações só passam para a página depois de a equipa as aprovar: envie-as no último passo. O resto muda logo."}
                </p>
              )}
              <fieldset disabled={material} className="flex min-w-0 flex-col gap-5">
                <Field
                  label="Nome do projecto"
                  maxLength={NAME_MAX}
                  placeholder="Kitanda Fácil"
                  error={errors.name?.message}
                  {...register("name")}
                />
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <Label htmlFor={taglineId}>Descrição curta</Label>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {tagline.length}/{TAGLINE_MAX}
                    </span>
                  </div>
                  <Textarea
                    id={taglineId}
                    rows={2}
                    maxLength={TAGLINE_MAX}
                    placeholder="O que é e para quem, numa frase."
                    aria-invalid={errors.tagline ? true : undefined}
                    aria-describedby={errors.tagline ? `${taglineId}-error` : undefined}
                    {...register("tagline")}
                  />
                  {errors.tagline && (
                    <p id={`${taglineId}-error`} className="text-sm font-medium text-destructive">
                      {errors.tagline.message}
                    </p>
                  )}
                </div>
                <SelectField
                  label="Categoria principal"
                  placeholder="Escolha a categoria"
                  error={errors.mainCategory?.message}
                  {...register("mainCategory")}
                >
                  <CategoryOptions />
                </SelectField>
                <div className="grid gap-4 sm:grid-cols-2">
                  {Array.from({ length: MAX_SECONDARY_CATEGORIES }, (_, index) => (
                    <SelectField
                      key={index}
                      label={`Categoria secundária ${index + 1} (opcional)`}
                      placeholder="Nenhuma"
                      value={secondaryAt(index)}
                      error={index === 0 ? errors.secondaryCategories?.message : undefined}
                      onChange={(event) => {
                        setSecondary(index, event.target.value);
                      }}
                    >
                      <CategoryOptions />
                    </SelectField>
                  ))}
                </div>
              </fieldset>
              <fieldset disabled={locked} className="grid min-w-0 gap-4 sm:grid-cols-2">
                <SelectField
                  label="Em que fase está?"
                  placeholder="Escolha a fase"
                  error={errors.stage?.message}
                  {...register("stage")}
                >
                  {stageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  label="Como se pode experimentar?"
                  placeholder="Escolha uma opção"
                  error={errors.availability?.message}
                  {...register("availability")}
                >
                  {availabilityOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectField>
              </fieldset>
            </>
          )}

          {step === 1 && (
            <>
              <fieldset disabled={material} className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <Label htmlFor={descriptionId}>Descrição completa (opcional)</Label>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {description.length}/{DESCRIPTION_MAX}
                  </span>
                </div>
                <Textarea
                  id={descriptionId}
                  rows={8}
                  maxLength={DESCRIPTION_MAX}
                  placeholder="O problema que resolve, como funciona, o que já conseguiu."
                  aria-invalid={errors.description ? true : undefined}
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-sm font-medium text-destructive">
                    {errors.description.message}
                  </p>
                )}
              </fieldset>
              {!uploadsEnabled && (
                <p className="text-sm text-muted-foreground">
                  O envio de novas imagens está temporariamente indisponível. Pode continuar a
                  editar o projecto.
                </p>
              )}
              <Group title="Logótipo">
                <LogoUploader
                  projectId={projectId}
                  uploadEnabled={uploadsEnabled && !locked && status !== "hidden"}
                  editable={!locked && status !== "hidden"}
                  name={name}
                  logoUrl={logoUrl}
                />
              </Group>
              <Group title="Galeria" hint="Opcional. Capturas de ecrã ou fotografias do projecto.">
                <GalleryUploader
                  projectId={projectId}
                  uploadEnabled={uploadsEnabled && !locked && status !== "hidden"}
                  editable={!locked && status !== "hidden"}
                  images={images}
                />
              </Group>
              <fieldset disabled={material} className="min-w-0">
                <Field
                  label="Vídeo (opcional)"
                  type="url"
                  inputMode="url"
                  placeholder="https://youtube.com/watch?v=…"
                  hint="Um endereço do YouTube ou do Vimeo."
                  error={errors.videoUrl?.message}
                  {...register("videoUrl")}
                />
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <SimilarNotice similar={similar} />
              <fieldset disabled={material} className="flex min-w-0 flex-col gap-5">
                <Field
                  label={
                    needsMainUrl(availability) ? "Link principal" : "Link principal (opcional)"
                  }
                  type="url"
                  inputMode="url"
                  placeholder="https://exemplo.com"
                  hint="Onde as pessoas experimentam, pedem acesso ou descarregam."
                  error={errors.mainUrl?.message}
                  {...register("mainUrl")}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  {linkFields.map((link) => (
                    <Field
                      key={link.field}
                      label={`${link.label} (opcional)`}
                      type="url"
                      inputMode="url"
                      placeholder="https://"
                      error={errors[link.field]?.message}
                      {...register(link.field)}
                    />
                  ))}
                </div>
              </fieldset>
              <fieldset disabled={locked} className="flex min-w-0 flex-col gap-6">
                <Group
                  title="Origem das visitas"
                  hint="A marca de origem ajuda as suas ferramentas de análise a identificar visitas vindas da Plura."
                >
                  <Choice
                    type="checkbox"
                    label="Usar utm_source=plura nas ligações"
                    {...register("tagLinks")}
                  />
                  {taggedLinks.length > 0 && (
                    <dl className="grid gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
                      {taggedLinks.map((link) => (
                        <div key={link.field}>
                          <dt className="font-medium">{link.label}</dt>
                          <dd className="mt-1 break-all text-muted-foreground">{link.href}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </Group>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    label="O código está disponível? (opcional)"
                    placeholder="Sem resposta"
                    error={errors.sourceCode?.message}
                    {...register("sourceCode")}
                  >
                    {sourceCodeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    label="Modelo de receita (opcional)"
                    placeholder="Sem resposta"
                    error={errors.monetization?.message}
                    {...register("monetization")}
                  >
                    {monetizationOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <Group title="Para quem é?" hint="Opcional. Pode escolher várias.">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {customerTypeOptions.map((option) => (
                      <Choice
                        key={option.value}
                        type="checkbox"
                        label={option.label}
                        value={option.value}
                        {...register("customerTypes")}
                      />
                    ))}
                  </div>
                </Group>
                <Group
                  title="Onde está a base do projecto?"
                  hint="Opcional. É uma declaração sua, mostrada como tal."
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                      label="País"
                      placeholder="Sem resposta"
                      error={errors.baseCountry?.message}
                      {...register("baseCountry")}
                    >
                      <option value="ao">Angola</option>
                      {countries.map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.name}
                        </option>
                      ))}
                    </SelectField>
                    {baseCountry === "ao" && (
                      <SelectField
                        label="Província"
                        placeholder="Sem resposta"
                        error={errors.baseProvince?.message}
                        {...register("baseProvince")}
                      >
                        {provinces.map((province) => (
                          <option key={province.key} value={province.key}>
                            {province.name}
                          </option>
                        ))}
                      </SelectField>
                    )}
                    <Field
                      label="Localidade"
                      placeholder="Talatona"
                      error={errors.baseLocality?.message}
                      {...register("baseLocality")}
                    />
                  </div>
                </Group>
                <Group
                  title="Desde quando se pode usar?"
                  hint="Opcional. Um produto que já existia antes de chegar à Plura mostra as duas datas, para não parecer novo."
                >
                  <div className="sm:max-w-60">
                    <Field
                      type="month"
                      label="Disponível desde"
                      placeholder="2023-03"
                      error={errors.availableSince?.message}
                      {...register("availableSince")}
                    />
                  </div>
                </Group>
                <Group
                  title="Qual é a ligação a Angola?"
                  hint="Opcional. Pode escolher várias. Não condiciona a publicação."
                >
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {angolaTieOptions.map((option) => (
                      <Choice
                        key={option.value}
                        type="checkbox"
                        label={option.label}
                        value={option.value}
                        {...register("angolaTies")}
                      />
                    ))}
                  </div>
                </Group>
                <Group
                  title="O que procura o projecto?"
                  hint="Opcional. Aparece na página, para quem puder ajudar."
                >
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {requestOptions.map((option) => (
                      <Choice
                        key={option.value}
                        type="checkbox"
                        label={option.label}
                        value={option.value}
                        {...register("requests")}
                      />
                    ))}
                  </div>
                </Group>
              </fieldset>
            </>
          )}

          {step === 3 && (
            <>
              <Group
                title="Criadores"
                hint="Opcional. Quem publica é responsável pela página; o crédito de criador é à parte, e só fica público quando a pessoa aceita."
              >
                <CreditsEditor projectId={projectId} credits={credits} />
              </Group>
              <Group title="Envio">
                {!locked && <SimilarNotice similar={similar} />}
                {locked && (
                  <p className="text-sm text-muted-foreground">
                    O projecto está em revisão. Para o editar, cancele o envio em &quot;Os meus
                    projectos&quot;.
                  </p>
                )}
                {published && (
                  <div className="flex flex-col gap-3" data-proposal={proposal ?? "none"}>
                    {proposal === "rejected" && initialProposal?.note && (
                      <p className="rounded-lg border border-coral/60 bg-coral/10 px-3 py-2.5 text-sm">
                        <span className="font-semibold">A equipa devolveu as alterações:</span>{" "}
                        {initialProposal.note}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {proposal === null
                        ? "O projecto está publicado. O que mudar aqui fica guardado sozinho; as alterações ao nome, às descrições, às categorias e aos links aparecem neste passo para enviar à equipa."
                        : proposal === "pending"
                          ? "As suas alterações estão em revisão. A página pública fica como está até a equipa decidir."
                          : "Tem alterações por enviar ao nome, às descrições, às categorias ou aos links. A página pública fica como está até a equipa as aprovar."}
                    </p>
                    {proposal !== null && (
                      <div className="flex flex-wrap gap-3">
                        {proposal === "pending" ? (
                          <Button
                            type="button"
                            variant="outline"
                            pending={busy === "cancel"}
                            onClick={() => {
                              void decideProposal("cancel");
                            }}
                          >
                            Cancelar o envio
                          </Button>
                        ) : (
                          <>
                            <Button
                              type="button"
                              size="lg"
                              className="h-11"
                              pending={busy === "send"}
                              disabled={submitting && busy !== "send"}
                              onClick={() => {
                                void decideProposal("send");
                              }}
                            >
                              Enviar alterações para revisão
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="lg"
                              className="h-11"
                              pending={busy === "discard"}
                              disabled={submitting && busy !== "discard"}
                              onClick={() => {
                                void decideProposal("discard");
                              }}
                            >
                              Descartar alterações
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {canSubmit(status) && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      A equipa da Plura revê cada projecto antes de ficar público. Recebe a resposta
                      em &quot;Os meus projectos&quot;.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        size="lg"
                        className="h-11"
                        pending={busy === "submit"}
                        onClick={() => {
                          void submit();
                        }}
                      >
                        Enviar para revisão
                      </Button>
                      <Button asChild variant="outline" size="lg" className="h-11">
                        <Link href={`/publicar/${projectId}/previsualizar`}>Pré-visualizar</Link>
                      </Button>
                    </div>
                  </>
                )}
              </Group>
            </>
          )}
        </div>
      </section>

      <div className="flex justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => {
            goTo(step - 1);
          }}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Anterior
        </Button>
        {step < steps.length - 1 && (
          <Button
            type="button"
            onClick={() => {
              goTo(step + 1);
            }}
          >
            Seguinte
            <HugeiconsIcon icon={ArrowRight01Icon} />
          </Button>
        )}
      </div>
    </div>
  );
}
