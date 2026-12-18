import { isCountryCode } from "@/lib/countries";

/** A country supplied by the deployment proxy, never by the beacon payload. */
export function visitCountry(value: string | null): string | null {
  const country = value?.trim().toLowerCase() ?? "";
  return country === "ao" || isCountryCode(country) ? country : null;
}

/** The links of a project whose clicks are counted, in the order they are shown. */
export const metricLinks = [
  { key: "main", label: "Visitar" },
  { key: "store", label: "Loja de aplicações" },
  { key: "source", label: "Código-fonte" },
  { key: "demo", label: "Demonstração" },
  { key: "docs", label: "Documentação" },
  { key: "other", label: "Outro link" },
  { key: "video", label: "Vídeo" },
] as const;

export type MetricLink = (typeof metricLinks)[number]["key"];

const linkKeys: readonly string[] = metricLinks.map((link) => link.key);

export function isMetricLink(value: unknown): value is MetricLink {
  return typeof value === "string" && linkKeys.includes(value);
}

/** The link key of each project field that holds an address. */
export const linkOfField = {
  mainUrl: "main",
  storeUrl: "store",
  sourceUrl: "source",
  demoUrl: "demo",
  docsUrl: "docs",
  otherUrl: "other",
  videoUrl: "video",
} as const satisfies Record<string, MetricLink>;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** The day an instant falls in, on Luanda's clock (UTC+1, all year): "2026-12-17". */
export function dayKeyOf(instant: Date): string {
  return new Date(instant.getTime() + HOUR_MS).toISOString().slice(0, 10);
}

/** The last `count` days up to and including `today`, oldest first. */
export function lastDays(today: string, count: number): string[] {
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) =>
    new Date(end - (count - 1 - index) * DAY_MS).toISOString().slice(0, 10),
  );
}

const shortDay = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "17 de dezembro" for a day key. */
export function formatDay(day: string): string {
  return shortDay.format(new Date(`${day}T00:00:00Z`));
}

const BOTS =
  /bot|crawl|spider|slurp|preview|fetch|scrape|monitor|headless|lighthouse|pingdom|curl|wget|python|httpclient|okhttp|axios|facebookexternalhit|whatsapp|telegram|embedly|quora|pinterest|vkshare|validator/i;

/** Whether a browser's name says it is a program and not a person. No name counts as one. */
export function isBot(userAgent: string | null | undefined): boolean {
  return !userAgent || userAgent.length < 20 || BOTS.test(userAgent);
}

function internalSource(pathname: string, search: URLSearchParams): string {
  if (pathname === "/") {
    return "home";
  }
  if (pathname === "/projectos") {
    return search.get("q") ? "search" : "explore";
  }
  const areas: [string, string][] = [
    ["/projectos/categorias", "categories"],
    ["/projectos/", "project"],
    ["/ranking", "ranking"],
    ["/anuncios", "announcements"],
    ["/mapa", "map"],
    ["/u/", "profile"],
    ["/@", "profile"],
    ["/notificacoes", "notifications"],
  ];
  return areas.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "plura";
}

/**
 * Where a visit came from. `from` is a path inside Plura or the address the
 * browser says it came from; `host` is Plura's own. Of another site only the
 * domain is kept, never the page.
 */
export function sourceOf(from: string | null | undefined, host: string): string {
  if (!from) {
    return "direct";
  }
  let url: URL;
  try {
    url = new URL(from, `https://${host}`);
  } catch {
    return "direct";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "direct";
  }
  if (from.startsWith("/") || url.host === host) {
    return internalSource(url.pathname, url.searchParams);
  }
  const domain = url.hostname.replace(/^www\./, "").toLowerCase();
  return /^[a-z0-9.-]{1,80}$/.test(domain) ? `site:${domain}` : "direct";
}

const sourceLabels: Record<string, string> = {
  direct: "Directo ou desconhecido",
  home: "Página inicial",
  explore: "Explorar",
  search: "Pesquisa da Plura",
  categories: "Categorias",
  project: "Outros projectos",
  ranking: "Ranking",
  announcements: "Anúncios",
  map: "Mapa",
  profile: "Perfis",
  notifications: "Notificações",
  plura: "Outras páginas da Plura",
};

export function sourceLabel(source: string): string {
  return source.startsWith("site:")
    ? source.slice(5)
    : (sourceLabels[source] ?? sourceLabels.plura ?? "");
}

/** "1 visita", "12 visitas". */
export function countLabel(count: number, one: string, many: string): string {
  return `${count.toLocaleString("pt-PT")} ${count === 1 ? one : many}`;
}

/** Who a record is refused for: the people whose visits say nothing about interest. */
export function isInsider(
  viewer: { id: string; role: string } | null,
  project: { ownerId: string; creatorIds: readonly string[] },
): boolean {
  if (!viewer) {
    return false;
  }
  return (
    viewer.role !== "user" ||
    viewer.id === project.ownerId ||
    project.creatorIds.includes(viewer.id)
  );
}
