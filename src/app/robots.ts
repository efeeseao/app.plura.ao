import { type MetadataRoute } from "next";

/** Search engines may read the public pages. The account and its forms are not for them. */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3100";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/notificacoes",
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
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
