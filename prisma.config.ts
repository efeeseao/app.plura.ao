import "dotenv/config";

import { defineConfig } from "prisma/config";

// Neon gives two connection strings. Migrations need the direct one; the
// pooled one (DATABASE_URL) is what the running app uses, in src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
