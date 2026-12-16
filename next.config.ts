import type { NextConfig } from "next";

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
  partialPrefetching: true,
  // Do not announce which framework serves the site.
  poweredByHeader: false,
  // The public address of a profile is /@username. A folder cannot start
  // with "@" (it means something else to the router), so it lives at /u.
  rewrites() {
    return Promise.resolve([{ source: "/@:username", destination: "/u/:username" }]);
  },
  redirects() {
    return Promise.resolve([
      { source: "/u/:username", destination: "/@:username", permanent: true },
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
