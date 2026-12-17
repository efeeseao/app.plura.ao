import { type MetadataRoute } from "next";

import { siteUrl } from "@/lib/seo";

/** The account and its forms are for nobody's index. */
const PRIVATE = [
  "/api/",
  "/admin",
  "/notificacoes",
  "/favoritos",
  "/conta",
  "/conta-apagada",
  "/boas-vindas",
  "/definicoes",
  "/publicar",
  "/projectos/meus",
  "/entrar",
  "/registar",
  "/recuperar-palavra-passe",
  "/repor-palavra-passe",
  "/manutencao",
];

/**
 * Crawlers that collect pages to train models. What creators publish here is
 * theirs: it may be found and quoted with a link, not absorbed into a model.
 */
export const TRAINING_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "meta-externalagent",
  "FacebookBot",
  "Amazonbot",
  "cohere-ai",
  "cohere-training-data-crawler",
  "Diffbot",
  "omgili",
  "AI2Bot",
  "ImagesiftBot",
];

/**
 * Crawlers that answer a person's question and link back to the page. Named
 * one by one, though they get the same rules as everyone, so that the choice
 * is written down and a group for "*" cannot be read as leaving them out.
 */
export const ANSWER_BOTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "DuckAssistBot",
  "MistralAI-User",
];

/** Search engines and assistants that answer with a link may read the public pages. Training crawlers may not. */
export default function robots(): MetadataRoute.Robots {
  // A preview deployment is a copy of the site at another address: not for any index.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: ANSWER_BOTS, allow: "/", disallow: PRIVATE },
      { userAgent: TRAINING_BOTS, disallow: "/" },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
