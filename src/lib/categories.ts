/**
 * The categories a project can pick: one main and up to two secondary. The
 * groups only organise the list; they cannot be picked. Keys are stored, so
 * a key must never change once projects use it.
 */
// prettier-ignore
export const categoryGroups = [
  { key: "technology", name: "Tecnologia", categories: [
    { key: "developer-tools", name: "Ferramentas para programadores" },
    { key: "artificial-intelligence", name: "Inteligência artificial" },
    { key: "ai-agents", name: "Agentes de IA" },
    { key: "machine-learning", name: "Machine learning" },
    { key: "data-analytics", name: "Dados e análise" },
    { key: "cybersecurity", name: "Cibersegurança" },
    { key: "privacy", name: "Privacidade" },
    { key: "apis", name: "APIs" },
    { key: "integrations", name: "Integrações" },
    { key: "automation", name: "Automação" },
    { key: "no-code", name: "No-code e low-code" },
    { key: "cloud-infrastructure", name: "Infra-estrutura cloud" },
    { key: "devops", name: "DevOps" },
    { key: "databases", name: "Bases de dados" },
    { key: "testing", name: "Testes" },
    { key: "monitoring", name: "Monitorização" },
    { key: "hosting", name: "Alojamento" },
    { key: "computer-vision", name: "Visão computacional" },
    { key: "voice", name: "Tecnologia de voz" },
    { key: "blockchain", name: "Blockchain" },
    { key: "iot", name: "Internet das coisas" },
    { key: "robotics", name: "Robótica" },
  ] },
  { key: "work", name: "Trabalho", categories: [
    { key: "productivity", name: "Produtividade" },
    { key: "collaboration", name: "Colaboração" },
    { key: "marketing", name: "Marketing" },
    { key: "sales", name: "Vendas" },
    { key: "design", name: "Design" },
    { key: "jobs", name: "Emprego" },
    { key: "people-management", name: "Gestão de pessoas" },
  ] },
  { key: "local-life", name: "Vida local", categories: [
    { key: "finance", name: "Finanças" },
    { key: "payments", name: "Pagamentos" },
    { key: "e-commerce", name: "Comércio electrónico" },
    { key: "local-services", name: "Serviços locais" },
    { key: "transport", name: "Transportes" },
    { key: "logistics", name: "Logística" },
    { key: "tourism", name: "Turismo" },
    { key: "real-estate", name: "Imobiliário" },
  ] },
  { key: "public-services", name: "Serviços públicos e bem-estar", categories: [
    { key: "government", name: "Governo" },
    { key: "citizenship", name: "Cidadania" },
    { key: "education", name: "Educação" },
    { key: "health", name: "Saúde" },
    { key: "wellbeing", name: "Bem-estar" },
  ] },
  { key: "culture", name: "Cultura e comunidade", categories: [
    { key: "communities", name: "Comunidades" },
    { key: "social-impact", name: "Impacto social" },
    { key: "media", name: "Media" },
    { key: "culture", name: "Cultura" },
    { key: "music", name: "Música" },
    { key: "languages", name: "Línguas" },
    { key: "games", name: "Jogos" },
    { key: "sport", name: "Desporto" },
  ] },
  { key: "environment", name: "Ambiente e produção", categories: [
    { key: "agriculture", name: "Agricultura" },
    { key: "fishing", name: "Pesca" },
    { key: "environment", name: "Ambiente" },
    { key: "energy", name: "Energia" },
    { key: "water", name: "Água" },
  ] },
  { key: "other", name: "Outras", categories: [
    { key: "other", name: "Outro" },
  ] },
] as const;

export type CategoryKey = (typeof categoryGroups)[number]["categories"][number]["key"];

const names = new Map<string, string>(
  categoryGroups.flatMap((group) => group.categories.map((item) => [item.key, item.name])),
);

export function isCategoryKey(value: string): value is CategoryKey {
  return names.has(value);
}

/** The same check, for places where the value must stay a plain string. */
export function categoryExists(value: string): boolean {
  return names.has(value);
}

/** The Portuguese name of a category, or nothing for a key that is not known. */
export function categoryName(key: string): string | undefined {
  return names.get(key);
}
