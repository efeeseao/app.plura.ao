// MapLibre draws its tiles in a web worker, which the browser has to load from
// a file of its own. This copies that file from the package into `public/`,
// so it is served from Plura's own address (the security policy allows no other).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const worker = join(
  dirname(require.resolve("maplibre-gl/package.json")),
  "dist",
  "maplibre-gl-worker.mjs",
);

mkdirSync(join(root, "public", "vendor"), { recursive: true });
copyFileSync(worker, join(root, "public", "vendor", "maplibre-gl-worker.mjs"));
