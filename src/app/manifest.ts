import { type MetadataRoute } from "next";

import { site } from "@/lib/seo";

/** What a phone needs to put Plura on its home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    lang: "pt-AO",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f1ea",
    theme_color: "#17243a",
    icons: [
      { src: "/brand/plura-app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      {
        src: "/brand/plura-app-icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
