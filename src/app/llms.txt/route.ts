import { listForAssistants } from "@/features/projects/queries";
import { categoryGroups, categoryName } from "@/lib/categories";
import { absolute, site } from "@/lib/seo";

/** One line of text, so a name cannot break the list or start a heading. */
function line(text: string): string {
  return text.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
}

/**
 * A plain guide to the site for assistants that read pages to answer people
 * (the llms.txt convention): what Plura is, where things are, and the
 * published projects. Only what is public anyway.
 */
export async function GET() {
  const projects = await listForAssistants();
  const text = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    'Publicar um projecto é gratuito. Os projectos são revistos pela equipa antes de ficarem públicos. A comunidade vota a favor ou contra cada projecto. O ranking semanal ordena os projectos que anunciaram nessa semana pelos apoios que receberam. Os espaços marcados como "Em destaque" ou "Patrocinado" são pagos e não contam para o ranking. O site está em português de Angola.',
    "",
    "## Páginas principais",
    "",
    `- [Sobre a Plura](${absolute("/sobre")}): o que é, como funciona e perguntas frequentes`,
    `- [Termos de utilização](${absolute("/termos")}): as regras para usar a plataforma`,
    `- [Política de privacidade](${absolute("/privacidade")}): que dados são recolhidos e para quê`,
    `- [Explorar projectos](${absolute("/projectos")}): pesquisa por nome, categoria, fase, província e pelo que cada projecto procura`,
    `- [Ranking semanal](${absolute("/ranking")}): a semana em curso e as semanas fechadas`,
    `- [Anúncios](${absolute("/anuncios")}): apresentações, primeiras versões e actualizações dos projectos`,
    `- [Categorias](${absolute("/projectos/categorias")}): os projectos por categoria`,
    `- [Mapa](${absolute("/mapa")}): os projectos por província de Angola e por país da diáspora`,
    `- [Patrocinadores](${absolute("/patrocinadores")}): quem apoia a plataforma e as regras do conteúdo pago`,
    "",
    "## Categorias",
    "",
    ...categoryGroups.flatMap((group) =>
      group.categories.map(
        (category) => `- [${category.name}](${absolute(`/projectos/categorias/${category.key}`)})`,
      ),
    ),
    "",
    "## Projectos publicados",
    "",
    ...(projects.length === 0
      ? ["Ainda não há projectos publicados."]
      : projects.map((project) => {
          const category = project.mainCategory ? categoryName(project.mainCategory) : undefined;
          return `- [${line(project.name)}](${absolute(`/projectos/${project.slug ?? ""}`)}): ${line(project.tagline)}${category ? ` (${category})` : ""}`;
        })),
    "",
    "## Opcional",
    "",
    `- [Mapa do site em XML](${absolute("/sitemap.xml")}): todas as páginas públicas`,
    `- [Manual da marca](${absolute("/brand")}): o símbolo, o logótipo e as cores`,
    "",
  ].join("\n");
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
