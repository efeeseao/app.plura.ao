import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

// One client for the whole server. In development, hot reload re-evaluates
// this module, so the client is kept on globalThis to avoid opening a new
// connection pool on every save.
const globalForPrisma = globalThis as unknown as {
  prisma?: { $disconnect: () => Promise<void> };
};

function createClient() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: env().DATABASE_URL }) });
}

/** Created on first use, so importing this file never needs a database. */
export function db() {
  const cached = globalForPrisma.prisma;
  // After `prisma generate` (a migration, for one), hot reload loads a new
  // PrismaClient class while the cached client still belongs to the old one
  // and knows nothing of the new models. Replace it instead of asking for a
  // restart of the dev server.
  if (cached instanceof PrismaClient) {
    return cached;
  }
  void cached?.$disconnect();
  const client = createClient();
  globalForPrisma.prisma = client;
  return client;
}
