// What Vercel runs to build the site (see vercel.json). A production build
// first checks its environment and brings the database up to date; a preview
// build does neither, so that a branch never changes the production data.

import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (process.env.VERCEL_ENV === "production") {
  run("node", ["scripts/preflight.mjs"]);
  run("pnpm", ["exec", "prisma", "migrate", "deploy"]);
}
run("pnpm", ["run", "build"]);
