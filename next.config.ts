import type { NextConfig } from "next";

import { imageHosts } from "./src/lib/image-hosts";

const isDev = process.env.NODE_ENV === "development";

/**
 * What the browser may load and where the page may send data. Anything not
 * listed is refused, so a script injected into a page has nowhere to come
 * from and nowhere to send what it reads.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js streams the page with inline scripts, and a per-request nonce
  // would turn every static page dynamic. Development also needs eval for
  // hot reload.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  // The components set colours and delays through style attributes.
  "style-src 'self' 'unsafe-inline'",
  // Profile photos and project logos can be on any https host.
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  // Profile photos go from the browser straight to UploadThing. The map
  // fetches its tiles and fonts from OpenFreeMap.
  "connect-src 'self' https://*.uploadthing.com https://*.ufs.sh https://tiles.openfreemap.org",
  // The confetti draws from a worker it builds in the page.
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  // Forms post to Plura. Signing in with a provider then redirects there.
  "form-action 'self' https://accounts.google.com https://github.com",
  // No other site may show Plura inside a frame (clickjacking).
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  ...(isDev
    ? []
    : [
        {
          key: "Content-Security-Policy-Report-Only",
          value: contentSecurityPolicy.replace(
            "script-src 'self' 'unsafe-inline'",
            "script-src 'self'",
          ),
        },
      ]),
  { key: "X-Content-Type-Options", value: "nosniff" },
  // For browsers that do not read frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  // Other sites learn which site a visitor came from, never which page.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  // Only over https, for two years. Not sent in development, which runs on http.
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Crawlers that read only the first HTML and run no script get the title
  // and description in <head> from the start. Setting this replaces the
  // framework's own list, so that list is repeated here, followed by the
  // assistants that fetch pages to answer people.
  htmlLimitedBots:
    /[\w-]-Google|Google-[\w-]|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|OAI-SearchBot|ChatGPT-User|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|DuckAssistBot|MistralAI-User/i,
  partialPrefetching: true,
  // Uploaded pictures are sent at the size they are shown, in AVIF or WebP.
  // Only from the hosts listed: resizing means this server fetching them.
  images: {
    localPatterns: [{ pathname: "/brand/**" }],
    remotePatterns: imageHosts.map((hostname) => ({ protocol: "https" as const, hostname })),
    formats: ["image/avif", "image/webp"],
    // What is uploaded never changes at the same address, so a resized copy keeps for a month.
    minimumCacheTTL: 2_678_400,
    deviceSizes: [360, 640, 828, 1080, 1280],
    imageSizes: [48, 64, 96, 128, 160, 256, 320],
  },
  // Do not announce which framework serves the site.
  poweredByHeader: false,
  redirects() {
    return Promise.resolve([
      { source: "/u/:username", destination: "/@:username", permanent: true },
      { source: "/en/u/:username", destination: "/en/@:username", permanent: true },
    ]);
  },
  headers() {
    return Promise.resolve([{ source: "/:path*", headers: securityHeaders }]);
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
