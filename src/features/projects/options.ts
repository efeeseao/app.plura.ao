interface Option<T extends string> {
  value: T;
  label: string;
}

const values = <T extends string>(options: readonly Option<T>[]) =>
  options.map((option) => option.value) as [T, ...T[]];

/**
 * Where a submission stands. Internal: the public never sees it as a label.
 * `draft`, `changes-requested`, `rejected` and `withdrawn` can be edited and sent.
 */
export const statusOptions = [
  { value: "draft", label: "Rascunho" },
  { value: "in-review", label: "Em revisão" },
  { value: "changes-requested", label: "Alterações pedidas" },
  { value: "published", label: "Publicado" },
  { value: "rejected", label: "Rejeitado" },
  { value: "withdrawn", label: "Retirado" },
  // Taken out of public view by the team. The owner still sees it, with the reason.
  { value: "hidden", label: "Ocultado pela equipa" },
] as const;
export type ProjectStatus = (typeof statusOptions)[number]["value"];

export function statusLabel(status: string): string {
  return statusOptions.find((option) => option.value === status)?.label ?? "Rascunho";
}

/** Whether the owner can change every field and send the project for review. */
export function canSubmit(status: string): boolean {
  return ["draft", "changes-requested", "rejected", "withdrawn"].includes(status);
}

export const stageOptions = [
  { value: "idea", label: "Ideia" },
  { value: "building", label: "Em construção" },
  { value: "prototype", label: "Protótipo" },
  { value: "production", label: "Em produção" },
  { value: "paused", label: "Em pausa" },
  { value: "discontinued", label: "Descontinuado" },
] as const;

export const availabilityOptions = [
  { value: "unavailable", label: "Ainda não se pode experimentar" },
  { value: "waitlist", label: "Lista de espera" },
  { value: "invite-only", label: "Só por convite" },
  { value: "public-beta", label: "Beta público" },
  { value: "available", label: "Disponível" },
] as const;

/** With these, people can try, ask for or download the project: it needs a link. */
export const needsMainUrl = (availability: string) =>
  availability !== "" && availability !== "unavailable";

export const sourceCodeOptions = [
  { value: "open-source", label: "Código aberto" },
  { value: "source-available", label: "Código consultável" },
  { value: "proprietary", label: "Proprietário" },
  { value: "not-applicable", label: "Não se aplica" },
  { value: "undisclosed", label: "Não divulgado" },
] as const;

export const monetizationOptions = [
  { value: "free", label: "Gratuito" },
  { value: "freemium", label: "Freemium" },
  { value: "paid", label: "Pago" },
  { value: "quote", label: "Sob orçamento" },
  { value: "undecided", label: "Por decidir" },
  { value: "not-applicable", label: "Não se aplica" },
] as const;

export const customerTypeOptions = [
  { value: "businesses", label: "Empresas" },
  { value: "people", label: "Pessoas" },
  { value: "public-sector", label: "Entidades públicas" },
  { value: "peer-to-peer", label: "Entre pessoas" },
] as const;

export const angolaTieOptions = [
  { value: "team-in-angola", label: "Equipa em Angola" },
  { value: "team-in-diaspora", label: "Equipa na diáspora" },
  { value: "serves-angola", label: "Serve Angola" },
  { value: "serves-diaspora", label: "Serve a diáspora" },
  { value: "other", label: "Outra ligação" },
] as const;

export const requestOptions = [
  { value: "feedback", label: "Feedback" },
  { value: "testers", label: "Testadores" },
  { value: "contributors", label: "Contribuidores" },
  { value: "development", label: "Desenvolvimento" },
  { value: "design", label: "Design" },
  { value: "marketing", label: "Marketing" },
  { value: "co-founder", label: "Co-fundador" },
  { value: "mentoring", label: "Mentoria" },
  { value: "customers", label: "Clientes" },
  { value: "partnerships", label: "Parcerias" },
  { value: "investment", label: "Investimento" },
] as const;

/** The extra links of a project, in the order they are shown. */
export const linkFields = [
  { field: "storeUrl", label: "Loja de aplicações" },
  { field: "sourceUrl", label: "Código-fonte" },
  { field: "demoUrl", label: "Demonstração" },
  { field: "docsUrl", label: "Documentação" },
  { field: "otherUrl", label: "Outro link" },
] as const;

export const optionValues = {
  stage: values(stageOptions),
  availability: values(availabilityOptions),
  sourceCode: values(sourceCodeOptions),
  monetization: values(monetizationOptions),
  customerTypes: values(customerTypeOptions),
  angolaTies: values(angolaTieOptions),
  requests: values(requestOptions),
};

/** The label of a stored value, or nothing when the value is not one of the options. */
export function labelOf(options: readonly Option<string>[], value: string | null | undefined) {
  return options.find((option) => option.value === value)?.label;
}
